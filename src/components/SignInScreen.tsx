import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { signIn } from '../data/firebase';
import { HELP_FORM, PRIVACY_URL, TERMS_URL } from '../data/session';
import { useUiLang } from './uiLanguage';
import { DisclaimerLine } from './DisclaimerLine';
import { LangSwitch } from './LangSwitch';

export const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="w-6 h-6 shrink-0" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
);

/** First screen of /app: Sign in with Google (main), or continue/try without sign-in. */
export function SignInScreen({ savedName, onStartLocal }: { savedName: string; onStartLocal: (fresh: boolean) => void }) {
  const lang = useUiLang();
  const hi = lang === 'hi';
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true); setMsg('');
    signIn().catch((e: any) => {
      setBusy(false);
      if (e?.code === 'auth/popup-blocked') setMsg(hi ? 'पॉपअप ब्लॉक है। अनुमति दें और फिर टैप करें।' : 'Popup blocked. Allow popups and tap again.');
      else if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') setMsg(hi ? 'साइन इन नहीं हुआ। फिर कोशिश करें।' : "Couldn't sign in. Try again.");
    });
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-sm space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-center">
          <div className="flex justify-end"><LangSwitch /></div>
          <div className="w-12 h-12 mx-auto rounded-xl bg-teal-700 text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">MyDavaOnline</h1>
          <p className="text-sm text-slate-600">{hi ? 'फार्मेसी का मुफ्त वेबपेज और काउंटर QR।' : 'Free pharmacy webpage and counter QR.'}</p>

          <div className="text-left bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 space-y-1.5">
            <p className="font-semibold">⚠ {hi ? 'साइन इन से पहले' : 'Before you sign in'}</p>
            <p>• {hi ? 'लाइसेंस, फार्मासिस्ट और स्टॉक की जानकारी की ज़िम्मेदारी आपकी है।' : 'You are responsible for your licence, pharmacist and stock details.'}</p>
            <p>• {hi ? 'MyDavaOnline मुफ्त टूल है। यह जानकारी की जांच नहीं करता और किसी नुकसान के लिए ज़िम्मेदार नहीं है।' : 'MyDavaOnline is a free tool. It does not verify details and is not liable for any loss.'}</p>
            <p>• {hi ? 'पेज दिखाने के लिए हम आपका Google ईमेल और स्टोर जानकारी रखते हैं।' : 'We store your Google email and store details to show your page.'}</p>
            <p>
              <a href={TERMS_URL} target="_blank" rel="noopener" className="underline font-medium">{hi ? 'शर्तें' : 'Terms'}</a>{' · '}
              <a href={PRIVACY_URL} target="_blank" rel="noopener" className="underline font-medium">{hi ? 'प्राइवेसी' : 'Privacy'}</a>
            </p>
          </div>

          <button type="button" onClick={go} disabled={busy}
            className="w-full flex items-center justify-center gap-3 px-5 py-4 text-base font-semibold text-slate-900 bg-white border-2 border-slate-400 rounded-xl shadow-sm">
            <GoogleG />
            <span>{busy ? (hi ? 'खुल रहा है…' : 'Opening Google…') : (hi ? 'Google से साइन इन' : 'Sign in with Google')}</span>
          </button>
          <p className="text-xs text-slate-500">{hi ? 'साइन इन करके आप शर्तों और प्राइवेसी पॉलिसी से सहमत होते हैं।' : 'By signing in you agree to the Terms and Privacy Policy.'}</p>
          {msg && <p className="text-sm font-semibold text-red-600">{msg}</p>}

          <div className="pt-3 border-t border-slate-200 space-y-2 text-sm">
            {savedName ? (
              <>
                <button type="button" onClick={() => onStartLocal(false)} className="block w-full font-semibold text-teal-800 underline">
                  {hi ? `बिना साइन इन जारी रखें: ${savedName}` : `Continue without sign-in: ${savedName}`}
                </button>
                <button type="button" onClick={() => onStartLocal(true)} className="block w-full text-slate-500 underline">
                  {hi ? 'नया शुरू करें (इस डिवाइस से पुरानी जानकारी हटेगी)' : 'Start fresh (clears old details on this device)'}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => onStartLocal(true)} className="block w-full font-semibold text-teal-800 underline">
                {hi ? 'बिना साइन इन आज़माएं' : 'Try without sign-in'}
              </button>
            )}
            <p className="text-xs text-slate-500">{hi ? 'सिर्फ इस डिवाइस में सेव होगा' : 'Saved on this device only'}</p>
          </div>
          <a href={HELP_FORM} target="_blank" rel="noopener" className="block text-xs text-slate-500 underline">{hi ? 'कोई दिक्कत? संपर्क करें' : 'Stuck? Contact us'}</a>
        </div>
        <DisclaimerLine />
      </div>
    </div>
  );
}
