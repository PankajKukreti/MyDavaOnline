// All saving and loading of store data.
//   Signed in:     Firestore  stores/{slug} (public page) and owners/{uid} ({ slug, draft })
//   Not signed in: this device only (localStorage 'mdo_local'; demo uses 'mdo_demo'); app work moves into the account at sign-in.
import { doc, getDoc, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore/lite';
import { db } from './firebase';
import type { MedicineItem, StoreProfile } from '../types/pharmacy';

export type StoreData = { profile: StoreProfile | null; medicines: MedicineItem[] };

// Same pattern and reserved names as the Firestore rules (5–30 letters).
export const RESERVED = ['demo', 'app', 'admin', 'help', 'about', 'www', 'index', '404'];
export const SLUG_OK = /^[a-z0-9][a-z0-9-]{4,29}$/;
export const MAX_MEDICINES = 500;
const LOCAL_KEY = 'mdo_local';
const localKey = () => ((window as any).__DEMO__ ? 'mdo_demo' : LOCAL_KEY);

let uid = '';
let slug = '';
let last: StoreData = { profile: null, medicines: [] };
export const isSignedIn = () => !!uid;
export const currentSlug = () => slug;

const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v)); // Firestore refuses "undefined"
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function loadLocal(): StoreData {
  try { const d = JSON.parse(localStorage.getItem(localKey()) || 'null'); if (d) return d; } catch {}
  return { profile: null, medicines: [] };
}
export function clearLocal() { try { localStorage.removeItem(localKey()); } catch {} }

/** Public page: read one store by its short name. */
export async function loadPublicStore(name: string): Promise<StoreData | null> {
  const snap = await getDoc(doc(db, 'stores', name));
  if (!snap.exists()) return null;
  const d = snap.data();
  return { profile: d.profile || null, medicines: d.medicines || [] };
}

/** Owner: load their store (or draft) after sign-in. Work done before sign-in moves in. */
export async function loadOwnerStore(userId: string): Promise<StoreData> {
  uid = userId;
  const own = await getDoc(doc(db, 'owners', uid));
  const o: any = own.exists() ? own.data() : {};
  if (o.slug) {
    const s = await loadPublicStore(o.slug);
    if (s) { slug = o.slug; last = s; return s; }
  }
  last = o.draft || { profile: null, medicines: [] };
  const local = loadLocal();
  if (!last.profile?.storeName && local.profile?.storeName) {
    last = plain(local);
    await setDoc(doc(db, 'owners', uid), { slug: '', draft: last });
    try { localStorage.removeItem(LOCAL_KEY); } catch {}
  }
  return last;
}

// Saves at most once every 3.5 s (the rules allow one per 3 s). Only the newest data is written.
let latest: StoreData | null = null;
let running: Promise<void> | null = null;
let lastWrite = 0;

async function writeOnce(data: StoreData) {
  if (slug) {
    await setDoc(doc(db, 'stores', slug), {
      ownerUid: uid, ...data, updatedAt: new Date().toISOString(), savedAt: serverTimestamp(),
    });
  } else {
    await setDoc(doc(db, 'owners', uid), { slug: '', draft: data });
  }
}

async function runQueue() {
  while (latest) {
    const data = latest; latest = null;
    const wait = lastWrite + 3500 - Date.now();
    if (wait > 0) await sleep(wait);
    try { await writeOnce(data); }
    catch (e: any) {
      if (e?.code !== 'permission-denied') throw e;
      await sleep(4000); // too fast: wait and try again by itself
      await writeOnce(data);
    }
    lastWrite = Date.now();
  }
}

/** Save everything. Before sign-in it stays on this phone. */
export function saveStore(profile: StoreProfile, medicines: MedicineItem[]): Promise<void> {
  last = plain({ profile, medicines: medicines.slice(0, MAX_MEDICINES) });
  if (!uid) {
    try { localStorage.setItem(localKey(), JSON.stringify(last)); return Promise.resolve(); }
    catch (e) { return Promise.reject(e); }
  }
  latest = last;
  if (!running) running = runQueue().finally(() => { running = null; });
  return running;
}

/** Makes a link name from the store name: "PK Medical Store" → "pk-medical-store". */
export function slugFrom(text: string): string {
  const s = String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length <= 30) return s;
  const cut = s.slice(0, 31);
  return (cut.lastIndexOf('-') > 4 ? cut.slice(0, cut.lastIndexOf('-')) : s.slice(0, 30)).replace(/-+$/, '');
}
/** City from the address: last part that isn't a PIN code. */
export function cityFrom(address: string): string {
  const parts = String(address || '').split(/[,\n]/).map((p) => p.replace(/\d{6}/g, '').trim()).filter(Boolean);
  return slugFrom(parts[parts.length - 1] || '');
}

/** Claim a link name. Store, account note and old link change together, or not at all. */
export async function claimSlug(name: string): Promise<'ok' | 'taken' | 'invalid'> {
  if (!SLUG_OK.test(name) || RESERVED.includes(name)) return 'invalid';
  if (name === slug) return 'ok';
  if (!uid) throw Object.assign(new Error('signin'), { code: 'unauthenticated' });
  const ref = doc(db, 'stores', name);
  const snap = await getDoc(ref);
  if (snap.exists() && snap.data().ownerUid !== uid) return 'taken';
  const profile = { ...(last.profile || {}), shortSlug: name };
  const b = writeBatch(db);
  b.set(ref, {
    ...plain({ ownerUid: uid, profile, medicines: last.medicines, updatedAt: new Date().toISOString() }),
    savedAt: serverTimestamp(),
  });
  b.set(doc(db, 'owners', uid), { slug: name });
  if (slug) b.delete(doc(db, 'stores', slug));
  try { await b.commit(); }
  catch (e: any) { if (e?.code === 'permission-denied') return 'taken'; throw e; }
  slug = name;
  lastWrite = Date.now();
  return 'ok';
}
