import React from 'react';
import { tr, useUiLang } from './uiLanguage';

/** Green help box (same design as step 1's "Go live in 5 minutes").
 *  phone: tap-to-open box at the top (phones only)
 *  desktop: always-open box for the right column (computers only)
 *  all: tap-to-open on phones, open on computers */
export function HelpBox({ title, tips, mode = 'all' }: { title: string; tips: string[]; mode?: 'phone' | 'desktop' | 'all' }) {
  const lang = useUiLang();
  const T = (s: string) => tr(s, lang);
  const list = tips.map((t) => <p key={t} className="pt-2">{T(t)}</p>);
  const phone = (
    <details className="lg:hidden bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 text-sm text-teal-950">
      <summary className="font-semibold cursor-pointer">{T(title)}</summary>
      {list}
    </details>
  );
  const desktop = (
    <div className="no-print hidden lg:block bg-teal-50 border border-teal-200 rounded-xl p-5 text-sm text-teal-950 space-y-1">
      <p className="font-semibold text-base">{T(title)}</p>
      {list}
    </div>
  );
  return <div className="no-print">{mode !== 'desktop' && phone}{mode !== 'phone' && desktop}</div>;
}

export const HELP_STEP2 = {
  title: '➕ How to add medicines / दवा कैसे जोड़ें',
  tips: [
    'Type name → pick from list → Qty → Add / नाम लिखें → सूची से चुनें → मात्रा → Add',
    'Not in the list? Type full name and company / सूची में नहीं? पूरा नाम और कंपनी लिखें',
    'Add at least 5 medicines / कम से कम 5 दवाइयां जोड़ें',
    'Update every week / हर हफ्ते अपडेट करें',
  ],
};
export const HELP_STEP3 = {
  title: '👀 What to check / क्या जांचें',
  tips: [
    'Name, licence and pharmacist are correct / नाम, लाइसेंस और फार्मासिस्ट सही हैं',
    'Photo is clear / फोटो साफ है',
    'Stock is right / स्टॉक सही है',
    'Next: link and QR / आगे: लिंक और QR',
  ],
};
export const HELP_STEP4 = {
  title: '🔗 How to go live / लाइव कैसे करें',
  tips: [
    'Confirm your link / अपना लिंक कन्फर्म करें',
    'Print the QR for your counter / काउंटर के लिए QR प्रिंट करें',
    'Share on WhatsApp / WhatsApp पर शेयर करें',
    'Update stock every week / हर हफ्ते स्टॉक अपडेट करें',
  ],
};
