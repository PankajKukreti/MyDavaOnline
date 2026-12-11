import React, { useState } from 'react';
import type { StoreProfile } from '../types/pharmacy';
import { claimSlug, cityFrom, RESERVED, SLUG_OK, slugFrom } from '../data/storeApi';
import { goSignIn, isLocal } from '../data/session';
import { friendlyError } from '../data/friendlyError';
import { GoogleG } from './SignInScreen';
import { tr, useUiLang } from './uiLanguage';

export const SHORT_BASE = 'https://mydavaonline.github.io/';

/** The public link customers should get: short link first, then own domain. */
export function publicLink(profile: StoreProfile): string {
  if (profile.shortSlug) return SHORT_BASE + profile.shortSlug;
  if (profile.customDomain?.trim()) return 'https://' + profile.customDomain.trim().replace(/^https?:\/\//, '');
  return (window as any).__APP_URL__ || '';
}

/** Link name made from the store name; city added if it's too short. */
function suggestion(p: StoreProfile) {
  const base = slugFrom(p.storeName || '');
  if (base.length >= 5) return base;
  return slugFrom(`${p.storeName || ''} ${cityFrom(p.address || '')}`);
}

/** Step 1 of screen 4: link name pre-filled from store name. One button: Confirm → Copy link. */
export function ShortLinkBox({ profile, onSave, readyIssue = '', onGoStep }: {
  profile: StoreProfile; onSave: (slug: string) => void; readyIssue?: '' | 'step1' | 'step2'; onGoStep?: (n: 1 | 2) => void;
}) {
  const lang = useUiLang();
  const T = (x: string) => tr(x, lang);
  const local = isLocal();
  const [slug, setSlug] = useState(profile.shortSlug || suggestion(profile));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const clean = slug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  const tooShort = !SLUG_OK.test(clean);
  const done = !!profile.shortSlug && profile.shortSlug === clean;
  const blocked = local || !!readyIssue || tooShort;

  const confirm = () => {
    if (local || readyIssue) return; // reason + action shown below the box
    if (tooShort) { setMsg('Link name needs at least 5 letters (a–z, 0–9, -). / लिंक नाम में कम से कम 5 अक्षर।'); return; }
    if (RESERVED.includes(clean)) { setMsg('This name is already booked. Try another. / यह नाम पहले से बुक है। दूसरा चुनें।'); return; }
    setBusy(true); setMsg('');
    claimSlug(clean).then((res) => {
      setBusy(false);
      if (res === 'ok') { onSave(clean); return; }
      const city = cityFrom(profile.address || '');
      const withCity = slugFrom(`${clean} ${city}`);
      if (res === 'taken' && city && !clean.endsWith(city) && withCity !== clean) {
        setSlug(withCity);
        setMsg('This name is already booked. We added your city. Confirm or change. / यह नाम बुक है। शहर जोड़ा है। कन्फर्म करें या बदलें।');
      } else {
        setMsg('This name is already booked. Try another. / यह नाम पहले से बुक है। दूसरा चुनें।');
      }
    }).catch((e) => { setBusy(false); setMsg(friendlyError(e)); });
  };

  const copy = () => {
    navigator.clipboard?.writeText(SHORT_BASE + profile.shortSlug)
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {});
  };

  return (
    <div className="no-print bg-white border-2 border-teal-200 rounded-xl p-4 sm:p-5 text-sm text-slate-800 space-y-3">
      <p className="font-semibold text-base">{T("1. Your shop's link / 1. आपकी दुकान का लिंक")}</p>
      <label className="flex items-stretch rounded-lg border-2 border-slate-300 focus-within:border-teal-600 bg-white overflow-hidden">
        <span className="pl-3 py-3 text-sm text-slate-400 flex items-center whitespace-nowrap select-none">mydavaonline.github.io/</span>
        <input value={slug} onChange={(e) => { setSlug(e.target.value); setMsg(''); }} maxLength={30}
          className="flex-1 min-w-0 pr-3 py-3 font-semibold text-slate-900 outline-none" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      </label>
      {!done && tooShort && !msg && <p className="text-xs font-semibold text-amber-700">{T('Needs at least 5 letters (a–z, 0–9, -). / कम से कम 5 अक्षर चाहिए।')}</p>}

      {done ? (
        <button type="button" onClick={copy}
          className="w-full px-4 py-3 text-base font-semibold text-slate-800 bg-white border-2 border-slate-300 rounded-lg">
          {copied ? T('Copied ✓ / कॉपी हुआ ✓') : T('📋 Copy link / लिंक कॉपी करें')}
        </button>
      ) : (
        <button type="button" onClick={confirm} disabled={busy}
          className={`w-full px-4 py-3 text-base font-semibold rounded-lg ${blocked ? 'text-slate-500 bg-slate-200' : 'text-white bg-teal-700'}`}>
          {busy ? T('Saving… / सेव हो रहा है…') : T('Confirm / कन्फर्म करें')}
        </button>
      )}

      {msg && <p className="text-xs font-semibold text-red-600">{T(msg)}</p>}
      {!local && readyIssue && !done && (
        <p className="text-xs font-semibold text-amber-800">
          ⚠ {readyIssue === 'step1' ? T('Fill store and pharmacist details first. / पहले स्टोर और फार्मासिस्ट की जानकारी भरें।') : T('Add at least 5 medicines first. / पहले कम से कम 5 दवाइयां जोड़ें।')}{' '}
          <button type="button" onClick={() => onGoStep?.(readyIssue === 'step1' ? 1 : 2)} className="underline">
            {readyIssue === 'step1' ? T('Go to step 1 / चरण 1 पर जाएं') : T('Go to step 2 / चरण 2 पर जाएं')}
          </button>
        </p>
      )}
      {local && (
        <div className="pt-2 border-t border-dashed border-slate-300 space-y-2">
          <p className="text-xs font-semibold text-amber-800">{T('Sign in to save your progress and get your link. / प्रगति सेव करने और लिंक पाने के लिए साइन इन करें।')}</p>
          <SignInButton />
        </div>
      )}
    </div>
  );
}

/** White Google sign-in button (used wherever sign-in is needed). */
export function SignInButton() {
  const lang = useUiLang();
  return (
    <button type="button" onClick={() => goSignIn()}
      className="w-full flex items-center justify-center gap-2 px-4 py-3 font-semibold text-slate-800 bg-white border-2 border-slate-300 rounded-lg">
      <GoogleG /><span>{tr((window as any).__DEMO__ ? 'Make your own page / अपना पेज बनाएं' : 'Sign in with Google / Google से साइन इन', lang)}</span>
    </button>
  );
}
