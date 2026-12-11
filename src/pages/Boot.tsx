// Decides what to show, based on the page:
//   /demo/     → builder, saved on this phone only
//   /app/      → language → sign in (or start without sign-in) → builder
//   /<name>    → public store page (via 404.html)
import React, { useEffect, useState } from 'react';
import App from '../App';
import { SignInScreen } from '../components/SignInScreen';
import { LanguagePicker } from '../components/LanguagePicker';
import { chosenUiLang, tr } from '../components/uiLanguage';
import { watchUser } from '../data/firebase';
import { clearLocal, loadLocal, loadOwnerStore, loadPublicStore } from '../data/storeApi';
import { friendlyError } from '../data/friendlyError';

const w = window as any;
type State = 'loading' | 'signin' | 'ready' | 'notfound' | 'error';

function startLocal() {
  w.__DATA__ = loadLocal(); w.__VIEW__ = ''; w.__IS_OWNER__ = true; w.__LOCAL__ = true;
}

export function Boot() {
  const mode: string = w.__MODE__ || 'demo';
  const [langDone, setLangDone] = useState(mode === 'public' || !!chosenUiLang());
  const [state, setState] = useState<State>(mode === 'demo' ? 'ready' : 'loading');
  const [appKey, setAppKey] = useState('x');
  const [err, setErr] = useState('');

  useEffect(() => {
    const fail = (e: any) => { setErr(friendlyError(e)); setState('error'); };
    if (mode === 'demo') { w.__LOCAL__ = true; return; }
    if (mode === 'public') {
      const name = decodeURIComponent(location.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
      if (!name) { location.replace('/'); return; }
      loadPublicStore(name).then((d) => {
        if (!d || !d.profile) { setState('notfound'); return; }
        w.__DATA__ = d; w.__VIEW__ = 'public'; w.__IS_OWNER__ = false;
        if (d.profile.storeName) document.title = d.profile.storeName;
        setState('ready');
      }).catch(fail);
      return;
    }
    return watchUser((u) => {
      if (!u) { setState('signin'); return; }
      setState('loading');
      loadOwnerStore(u.uid).then((d) => {
        w.__DATA__ = d; w.__VIEW__ = ''; w.__IS_OWNER__ = true; w.__LOCAL__ = false;
        setAppKey(u.uid); setState('ready');
      }).catch(fail);
    });
  }, []);

  if (!langDone) return <LanguagePicker onDone={() => setLangDone(true)} />;
  if (state === 'ready') return <App key={appKey} />;
  if (state === 'signin') return (
    <SignInScreen
      savedName={loadLocal().profile?.storeName || ''}
      onStartLocal={(fresh) => {
        if (fresh) clearLocal();
        startLocal(); setAppKey('local' + Date.now()); setState('ready');
      }} />
  );
  const text =
    state === 'loading' ? tr('Loading… / लोड हो रहा है…')
    : state === 'notfound' ? tr('Store not found. Check the link. / स्टोर नहीं मिला। लिंक जांचें।')
    : tr(err);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center text-slate-700">
      <p className="text-base font-medium">{text}</p>
      {state !== 'loading' && <a href="/" className="text-sm underline">MyDavaOnline</a>}
    </div>
  );
}
