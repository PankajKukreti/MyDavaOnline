// Shared pieces around the builder: Help menu, top "saved on this phone" bar, popups.
import React, { useState } from 'react';
import { currentEmail, logOut } from '../data/firebase';
import { GUIDE_PDF_URL, HELP_FORM, goSignIn, isLocal } from '../data/session';
import { tr, useUiLang } from './uiLanguage';

const item = 'block w-full text-left px-4 py-3 hover:bg-slate-50 border-t border-slate-100 first:border-t-0';

/** 💬 Help button with: Guide, Problem/feedback, Paid services, Disclaimer, Sign out. */
export function HelpButton({ onGuide, onDisclaimer }: { onGuide: () => void; onDisclaimer: () => void }) {
  const [open, setOpen] = useState(false);
  const email = isLocal() ? '' : currentEmail();
  const close = () => setOpen(false);
  return (
    <div className="no-print fixed right-4 bottom-24 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden text-sm w-64">
          {GUIDE_PDF_URL
            ? <a href={GUIDE_PDF_URL} target="_blank" rel="noopener" onClick={close} className={item}>📖 Guide / गाइड</a>
            : <button type="button" onClick={() => { close(); onGuide(); }} className={item}>📖 Guide / गाइड</button>}
          <a href={HELP_FORM} target="_blank" rel="noopener" onClick={close} className={item}>💬 Problem or feedback / समस्या या सुझाव</a>
          <a href={HELP_FORM} target="_blank" rel="noopener" onClick={close} className={item}>⭐ Domain, other services · ₹500 onwards / डोमेन, अन्य सेवाएं · ₹500 से</a>
          <button type="button" onClick={() => { close(); onDisclaimer(); }} className={item}>⚠ Disclaimer / अस्वीकरण</button>
          {email && (
            <button type="button" onClick={logOut} className={item}>
              <span className="block">Sign out / साइन आउट</span>
              <span className="block text-xs text-slate-500 truncate">{email}</span>
            </button>
          )}
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)}
        className="bg-slate-800 text-white text-sm font-semibold px-4 py-3 rounded-full shadow-lg">
        {open ? '✕' : '💬 Help / मदद'}
      </button>
    </div>
  );
}

/** Pinned bar while not signed in: "Saved on this phone only · Sign in to save". */
export function LocalBar() {
  useUiLang();
  if (!isLocal()) return null;
  return (
    <div className="no-print bg-amber-100 text-amber-950 text-sm px-4 py-2 flex items-center justify-between gap-3">
      <span>Saved on this device only / सिर्फ इस डिवाइस में सेव</span>
      <button type="button" onClick={() => goSignIn()}
        className="px-3 py-1.5 font-semibold bg-white border border-amber-400 rounded-lg whitespace-nowrap">{(window as any).__DEMO__ ? 'Make your page / अपना पेज बनाएं' : 'Sign in to save / साइन इन करें'}</button>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="no-print fixed inset-0 z-[60] bg-slate-900/50 flex items-end sm:items-center justify-center sm:p-6" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-6 space-y-4 text-sm text-slate-700" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="text-slate-500 text-xl px-2">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function DisclaimerModal({ onClose }: { onClose: () => void }) {
  const lang = useUiLang();
  return (
    <Modal title={tr('Disclaimer / अस्वीकरण', lang)} onClose={onClose}>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>All details are entered by the store owner. / सारी जानकारी स्टोर मालिक ने भरी है।</li>
        <li>MyDavaOnline does not check or verify them. / MyDavaOnline इसकी जांच नहीं करता।</li>
        <li>Independent free tool, not a government service. / स्वतंत्र मुफ्त टूल, सरकारी सेवा नहीं।</li>
        <li>Stock and prices can change. Confirm with the store. / स्टॉक और दाम बदल सकते हैं। स्टोर से पूछें।</li>
        <li>Not medical advice. Ask your doctor or pharmacist. / यह चिकित्सा सलाह नहीं है। डॉक्टर या फार्मासिस्ट से पूछें।</li>
      </ul>
    </Modal>
  );
}

export function AboutModal({ onClose }: { onClose: () => void }) {
  const lang = useUiLang();
  const share = `https://wa.me/?text=${encodeURIComponent(tr('MyDavaOnline: free pharmacy webpage and QR poster. https://mydavaonline.github.io/ / MyDavaOnline: फार्मेसी का मुफ्त वेबपेज और QR पोस्टर। https://mydavaonline.github.io/', lang))}`;
  return (
    <Modal title={tr('Guide / गाइड', lang)} onClose={onClose}>
      <ol className="list-decimal pl-5 space-y-1">
        <li>Fill store and pharmacist details. / स्टोर व फार्मासिस्ट की जानकारी भरें।</li>
        <li>Add at least 5 medicines. / कम से कम 5 दवाइयां जोड़ें।</li>
        <li>Check your public page. / अपना पब्लिक पेज देखें।</li>
        <li>Confirm your link and print the QR. / लिंक कन्फर्म करें और QR प्रिंट करें।</li>
      </ol>
      <div className="flex flex-col sm:flex-row gap-2">
        <a href={share} target="_blank" rel="noopener" className="flex-1 text-center px-4 py-3 font-semibold text-white bg-teal-700 rounded-xl">📤 Share with chemists / दूसरे केमिस्ट को भेजें</a>
        <a href={HELP_FORM} target="_blank" rel="noopener" className="flex-1 text-center px-4 py-3 font-medium text-slate-700 border border-slate-300 rounded-xl">💬 Contact us / संपर्क करें</a>
      </div>
    </Modal>
  );
}
