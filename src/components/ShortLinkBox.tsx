import React, { useState } from 'react';
import type { StoreProfile } from '../types/pharmacy';

export const REGISTRY_URL =
  'https://script.google.com/macros/s/AKfycbxXhOvVV0aH_Q6tvjlafRamtlva46CBgAxprnEzeTvuz9QVeq-selkZyENRTII8V-ohSQ/exec';
export const SHORT_BASE = 'https://mydavaonline.github.io/';

/** The public link customers should get: short link first, then Google Site, then the raw store link. */
export function publicLink(profile: StoreProfile): string {
  if (profile.shortSlug) return SHORT_BASE + profile.shortSlug;
  if (profile.customDomain?.trim()) return 'https://' + profile.customDomain.trim().replace(/^https?:\/\//, '');
  return (window as any).__APP_URL__ || '';
}

const suggest = (name: string) =>
  name.toLowerCase().replace(/medical|store|pharmacy|chemists?|&/g, ' ').replace(/[^a-z0-9]+/g, '').slice(0, 20);

export function ShortLinkBox({ profile, onSave }: { profile: StoreProfile; onSave: (slug: string) => void }) {
  const isDemo = !!(window as any).__DEMO__;
  const [slug, setSlug] = useState(profile.shortSlug || suggest(profile.storeName || ''));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const clean = slug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);

  const claim = async () => {
    if (clean.length < 3) { setMsg('Use at least 3 letters / कम से कम 3 अक्षर'); return; }
    if (isDemo) { setMsg('Demo only. Your real short link works after you set up your own copy.'); return; }
    setBusy(true); setMsg('');
    try {
      const q = new URLSearchParams({
        a: 'claim', s: clean, u: (window as any).__APP_URL__ || '', k: (window as any).__OWNER_KEY__ || '',
        n: profile.storeName || '', c: (profile.address || '').split(/[,\n]/).slice(-2).join(',').trim(),
      });
      const res = await fetch(`${REGISTRY_URL}?${q}`).then((r) => r.json());
      if (res.ok) { onSave(clean); setMsg('Your short link is ready ✓ / आपका लिंक तैयार है ✓'); }
      else if (res.error === 'taken') setMsg('This name is taken, try another (add your city) / यह नाम ले लिया गया है');
      else setMsg('Could not save: ' + res.error);
    } catch {
      setMsg('No internet? Please try again. / दोबारा कोशिश करें');
    }
    setBusy(false);
  };

  return (
    <div className="no-print bg-teal-50 border border-teal-200 rounded-xl p-5 text-sm text-teal-950 space-y-3">
      <p className="font-semibold text-base">Your short website link / आपका छोटा लिंक</p>
      <p>Pick a short name for your store. It goes on your QR poster. / अपने स्टोर का छोटा नाम चुनें।</p>
      <div className="flex items-stretch rounded-lg border border-teal-300 bg-white overflow-hidden">
        <span className="px-2 py-2 text-xs text-slate-500 bg-slate-50 flex items-center whitespace-nowrap">mydavaonline.github.io/</span>
        <input value={slug} onChange={(e) => setSlug(e.target.value)} maxLength={30} placeholder="pkmedical"
          className="flex-1 min-w-0 px-2 py-2 font-semibold outline-none" />
      </div>
      <button type="button" onClick={claim} disabled={busy}
        className="w-full px-4 py-2.5 font-semibold text-teal-800 bg-white border border-teal-400 rounded-lg">
        {busy ? 'Saving… / सेव हो रहा है…' : profile.shortSlug === clean ? '✓ Saved · Update' : 'Get my short link / लिंक बनाएं'}
      </button>
      {msg && <p className={`text-xs font-semibold ${msg.includes('✓') ? 'text-emerald-700' : 'text-red-600'}`}>{msg}</p>}
      {profile.shortSlug && (
        <p className="pt-3 border-t border-dashed border-teal-300 text-xs break-all">
          Live: <a href={SHORT_BASE + profile.shortSlug} target="_blank" rel="noopener" className="font-semibold underline">{SHORT_BASE.replace('https://', '') + profile.shortSlug}</a>
        </p>
      )}
    </div>
  );
}
