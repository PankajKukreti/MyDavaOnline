import React from 'react';
import { setUiLang, useUiLang } from './uiLanguage';

/** Small EN | हिंदी switch, same everywhere. */
export function LangSwitch() {
  const lang = useUiLang();
  return (
    <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden text-xs font-semibold shrink-0">
      {(['en', 'hi'] as const).map((l) => (
        <button key={l} type="button" onClick={() => setUiLang(l)}
          className={`px-2.5 py-1.5 ${lang === l ? 'bg-teal-700 text-white' : 'text-slate-600 bg-white'}`}>
          {l === 'en' ? 'EN' : 'हिंदी'}
        </button>
      ))}
    </div>
  );
}
