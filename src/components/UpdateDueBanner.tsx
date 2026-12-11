import React from 'react';
import { tr, useUiLang } from './uiLanguage';

/** Reminds the owner when stock is more than 7 days old (replaces the weekly email). */
export function UpdateDueBanner({ storeName, lastUpdatedIso, onUpdate }: { storeName: string; lastUpdatedIso?: string; onUpdate: () => void }) {
  const lang = useUiLang();
  if (!lastUpdatedIso) return null;
  const last = new Date(lastUpdatedIso);
  if (isNaN(last.getTime())) return null;
  if (Date.now() - last.getTime() < 7 * 86400000) return null;
  return (
    <div className="no-print bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 text-sm text-amber-950">
      <span>⏰ {storeName}: {tr('stock update due / स्टॉक अपडेट करें', lang)}</span>
      <button type="button" onClick={onUpdate}
        className="px-4 py-2 font-semibold border border-amber-400 bg-white rounded-lg whitespace-nowrap">{tr('Update / अपडेट', lang)}</button>
    </div>
  );
}
