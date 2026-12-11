import React from 'react';
import { setUiLang } from './uiLanguage';
import { DisclaimerLine } from './DisclaimerLine';

/** Very first screen: pick English or हिंदी. Shown once; saved on the phone. */
export function LanguagePicker({ onDone }: { onDone: () => void }) {
  const pick = (l: 'en' | 'hi') => { setUiLang(l); onDone(); };
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-center">
        <p className="text-lg font-bold text-slate-900">Choose language · भाषा चुनें</p>
        <button type="button" onClick={() => pick('en')}
          className="w-full py-4 text-lg font-semibold text-slate-900 bg-white border-2 border-slate-300 rounded-xl">English</button>
        <button type="button" onClick={() => pick('hi')}
          className="w-full py-4 text-lg font-semibold text-slate-900 bg-white border-2 border-slate-300 rounded-xl">हिंदी</button>
        <DisclaimerLine className="pt-2" />
      </div>
    </div>
  );
}
