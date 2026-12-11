import React, { useState } from 'react';
import { DisclaimerModal } from './AppChrome';
import { PRIVACY_URL, TERMS_URL } from '../data/session';
import { useUiLang } from './uiLanguage';

/** Small grey line shown on every screen (mandatory disclaimer + Terms, Privacy). */
export function DisclaimerLine({ className = '' }: { className?: string }) {
  const lang = useUiLang();
  const [open, setOpen] = useState(false);
  const hi = lang === 'hi';
  return (
    <div className={`no-print text-xs text-slate-500 text-center leading-relaxed ${className}`}>
      {open && <DisclaimerModal onClose={() => setOpen(false)} />}
      <span>{hi ? 'MyDavaOnline · स्वतंत्र मुफ्त टूल, सरकारी सेवा नहीं।' : 'MyDavaOnline · Independent free tool, not a government service.'}</span>{' '}
      <button type="button" onClick={() => setOpen(true)} className="underline">{hi ? 'अस्वीकरण' : 'Disclaimer'}</button>
      {' · '}<a href={TERMS_URL} target="_blank" rel="noopener" className="underline">{hi ? 'शर्तें' : 'Terms'}</a>
      {' · '}<a href={PRIVACY_URL} target="_blank" rel="noopener" className="underline">{hi ? 'प्राइवेसी' : 'Privacy'}</a>
    </div>
  );
}
