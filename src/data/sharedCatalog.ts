// Shared medicine names across stores (Firestore "catalog").
// Only name, salt, company and pack are shared — never quantity or prices.
// A name shows to others only after 2 different stores have added it.
import { collection, doc, getDoc, getDocs, increment, limit, query, setDoc, updateDoc, where } from 'firebase/firestore/lite';
import { auth, db } from './firebase';
import type { CatalogMedicine } from './essentialMedicines';

const keyOf = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const cache = new Map<string, CatalogMedicine[]>();

/** Up to 10 shared names starting with what was typed (3+ letters). */
export async function searchShared(text: string): Promise<CatalogMedicine[]> {
  const k = keyOf(text);
  if (k.length < 3) return [];
  if (cache.has(k)) return cache.get(k)!;
  const q = query(collection(db, 'catalog'), where('key', '>=', k), where('key', '<=', k + ''), limit(10));
  const snap = await getDocs(q);
  const out = snap.docs.map((d) => d.data()).filter((d: any) => (d.count || 0) >= 2).map((d: any) => ({
    brandName: d.brandName, genericName: d.genericName, manufacturer: d.manufacturer,
    packSize: d.packSize, ptrPrice: 0, ptcPrice: 0, barcode: 'SH-' + d.key,
  }));
  cache.set(k, out);
  return out;
}

/** Adds this store's "vote" for a new medicine name (signed-in only, never blocks). */
export async function contributeShared(m: { brandName: string; genericName: string; manufacturer: string; packSize: string }) {
  const uid = auth.currentUser?.uid;
  const key = keyOf(m.brandName);
  if (!uid || key.length < 3) return;
  try {
    const ref = doc(db, 'catalog', key);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        key, brandName: m.brandName.slice(0, 60), genericName: m.genericName.slice(0, 80),
        manufacturer: m.manufacturer.slice(0, 60), packSize: m.packSize.slice(0, 30),
        stores: { [uid]: true }, count: 1,
      });
    } else if (!snap.data().stores?.[uid]) {
      await updateDoc(ref, { [`stores.${uid}`]: true, count: increment(1) });
    }
  } catch { /* sharing is a bonus; never stop the chemist */ }
}
