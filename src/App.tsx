import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  DEFAULT_MEDICINES,
  DEFAULT_STORE_PROFILE,
  EMPTY_STORE_PROFILE,
  MedicineItem,
  STATE_PRESETS,
  StoreProfile,
} from './types/pharmacy';
import { StoreSetupForm } from './components/StoreSetupForm';
import { StockSheetEditor } from './components/StockSheetEditor';
import { PublicPortalPreview } from './components/PublicPortalPreview';
import { QrStandeeAndPlans } from './components/QrStandeeAndPlans';
import { isSampleId } from './components/StockSheetEditor';
import { publicLink } from './components/ShortLinkBox';
import { tr, useUiLang } from './components/uiLanguage';
import { LangSwitch } from './components/LangSwitch';
import { UpdateDueBanner } from './components/UpdateDueBanner';
import { AboutModal, DisclaimerModal, HelpButton, LocalBar } from './components/AppChrome';
import { saveStore } from './data/storeApi';
import { friendlyError } from './data/friendlyError';
import { currentEmail, logOut } from './data/firebase';
import { HELP_FORM, isLocal } from './data/session';
import { DisclaimerLine } from './components/DisclaimerLine';

type ActiveTab = 'setup' | 'stock' | 'portal' | 'standee';

export default function App() {
  const lang = useUiLang();
  const T = (s: string) => tr(s, lang);
  const [activeTab, setActiveTab] = useState<ActiveTab>('setup');
  const [standalonePublic, setStandalonePublic] = useState<boolean>(() => {
    const w = window as any;
    const emptyStore = !w.__DATA__?.profile?.storeName;
    return w.__VIEW__ === 'public' && !(w.__IS_OWNER__ && emptyStore);
  });

  const canEdit = !!(window as any).__IS_OWNER__;
  const [profile, setProfile] = useState<StoreProfile>(() => {
    const p = (window as any).__DATA__?.profile;
    return p ? { ...EMPTY_STORE_PROFILE, ...p } : EMPTY_STORE_PROFILE;
  });
  const [medicines, setMedicines] = useState<MedicineItem[]>(() => {
    const m = (window as any).__DATA__?.medicines;
    return m && m.length ? m : [];
  });

  const [saveMsg, setSaveMsg] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [blockedMsg, setBlockedMsg] = useState('');
  const [showAbout, setShowAbout] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const firstRun = React.useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (standalonePublic || !canEdit) return;
    const local = isLocal();
    if (!local) setSaveMsg('Saving… / सेव हो रहा है…');
    const t = setTimeout(() => {
      saveStore(cleanProfile(profile), medicines)
        .then(() => {
          setSaveMsg(local ? 'Saved on this device ✓ / डिवाइस में सेव ✓' : 'Saved ✓ / सेव हो गया ✓');
          setTimeout(() => setSaveMsg((m) => (m.startsWith('Saved') ? '' : m)), 3000);
        })
        .catch((e: any) => setSaveMsg(friendlyError(e)));
    }, 1500);
    return () => clearTimeout(t);
  }, [profile, medicines]);

  const handleFillSample = () => {
    setProfile({
      ...DEFAULT_STORE_PROFILE,
      lastUpdatedIso: new Date().toISOString(),
    });
    setMedicines(DEFAULT_MEDICINES);
  };

  const handleClearFields = () => {
    setProfile({
      ...EMPTY_STORE_PROFILE,
      lastUpdatedIso: new Date().toISOString(),
    });
  };

  const handleMarkVerifiedToday = () => {
    setProfile((prev) => ({ ...prev, lastUpdatedIso: new Date().toISOString() }));
  };

  const handleChangeMedicines = (items: MedicineItem[]) => {
    setMedicines(items);
    setProfile((prev) => ({ ...prev, lastUpdatedIso: new Date().toISOString() }));
  };

  const livePreviewUrl =
    publicLink(profile);

  if (standalonePublic) {
    return (
      <>{canEdit && (
        <div className="no-print sticky top-0 z-40 bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
          <span>{T('Your public page / आपका पब्लिक पेज')}</span>
          <button type="button" onClick={() => setStandalonePublic(false)}
            className="px-4 py-1.5 font-semibold bg-teal-600 rounded-lg whitespace-nowrap">✏️ {T('Edit / बदलें')}</button>
        </div>
      )}
      <PublicPortalPreview profile={profile} medicines={medicines} standalone /></>
    );
  }

  const storeLabel = profile.storeName?.trim() || T('Your store / आपका स्टोर');
  const navItems: Array<{ id: ActiveTab; step: number; label: string; subtitle: string }> = [
    { id: 'setup', step: 1, label: T('Store details / स्टोर जानकारी'), subtitle: T('Store and pharmacist / स्टोर और फार्मासिस्ट') },
    { id: 'stock', step: 2, label: T('Medicine stock / दवा स्टॉक'), subtitle: `${medicines.length} ${T('medicines / दवाइयां')}` },
    { id: 'portal', step: 3, label: T('Check details / जानकारी जांचें'), subtitle: T('What customers see / ग्राहक क्या देखेंगे') },
    { id: 'standee', step: 4, label: T('Link and QR / लिंक और QR'), subtitle: T('Print for your counter / काउंटर के लिए प्रिंट') },
  ];

  const done1 = !!(profile.storeName && profile.drugLicenseNumbers && profile.address &&
    profile.licenseHolderName && profile.pharmacistName && profile.pharmacistRegNo && profile.pharmacistPhotoUrl);
  const realCount = medicines.filter((m) => !isSampleId(m.id)).length;
  const done2 = realCount >= 5;
  // Every step opens freely. Only confirming the link (step 4) needs steps 1 and 2 done.
  const canOpen = (_id: ActiveTab) => true;
  const missing1 = ([
    [profile.storeName, 'Store name / स्टोर का नाम'], [profile.drugLicenseNumbers, 'Licence no. / लाइसेंस नं.'],
    [profile.address, 'Address / पता'], [profile.licenseHolderName, 'Licence holder / लाइसेंस धारक'],
    [profile.pharmacistName, 'Pharmacist name / फार्मासिस्ट का नाम'], [profile.pharmacistRegNo, 'Pharmacist reg. no. / रजि. नंबर'],
    [profile.pharmacistPhotoUrl, 'Pharmacist photo / फार्मासिस्ट फोटो'],
  ] as const).filter(([v]) => !String(v || '').trim()).map(([, l]) => T(l));
  const openTab = (id: ActiveTab) => { if (canOpen(id)) { setActiveTab(id); setShowErrors(false); setBlockedMsg(''); window.scrollTo(0, 0); } };
  const activeIndex = navItems.findIndex((n) => n.id === activeTab);
  const progressHint = !done1
    ? T('Step 1: fill store and pharmacist details / स्टोर व फार्मासिस्ट की जानकारी भरें')
    : !done2
    ? T(`Step 2: add ${5 - realCount} more medicine(s) / ${5 - realCount} और दवा जोड़ें`)
    : T('All set. Confirm your link and print the QR ✓ / सब तैयार ✓');
  const goNext = () => {
    const next = navItems[activeIndex + 1];
    if (!next) return;
    if (canOpen(next.id)) { openTab(next.id); return; }
    setShowErrors(true);
    setBlockedMsg(progressHint);
    const firstEmpty = ([
      ['store-name', profile.storeName], ['license-numbers', profile.drugLicenseNumbers],
      ['store-address', profile.address], ['req-holder', profile.licenseHolderName],
      ['req-pharmacist', profile.pharmacistName], ['req-reg', profile.pharmacistRegNo],
      ['req-photo', profile.pharmacistPhotoUrl],
    ] as const).find(([, v]) => !String(v || '').trim());
    const target = document.getElementById(!done1 && firstEmpty ? firstEmpty[0] : 'add-medicine');
    if (!done1 && activeTab !== 'setup') setActiveTab('setup');
    setTimeout(() => target?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  };
  const goBack = () => { const prev = navItems[activeIndex - 1]; if (prev) openTab(prev.id); };
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const ok = !(e.target as HTMLElement).closest('input,textarea,select,table,.overflow-x-auto');
    swipeRef.current = { x: t.clientX, y: t.clientY, ok };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const st = swipeRef.current; swipeRef.current = null;
    if (!st || !st.ok) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dx) < 90 || Math.abs(dy) > 60) return;
    if (dx < 0) goNext(); else goBack();
  };

  const progressPct = (done1 ? 50 : 0) + (done2 ? 50 : Math.min(realCount, 5) * 10 * (done1 ? 1 : 0));
  const activeItem = navItems[activeIndex] ?? navItems[0];
  const statePreset = STATE_PRESETS[profile.statePreset];
  const email = isLocal() ? '' : currentEmail();
  const saveOk = saveMsg.includes('✓') || saveMsg.startsWith('Saving');
  const goHome = () => { setActiveTab('setup'); window.scrollTo(0, 0); };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <HelpButton onGuide={() => setShowAbout(true)} onDisclaimer={() => setShowDisclaimer(true)} />
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
      {showDisclaimer && <DisclaimerModal onClose={() => setShowDisclaimer(false)} />}
      {/* Desktop left sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <button type="button" onClick={goHome} className="px-5 py-5 border-b border-slate-200 text-left">
          <span className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 truncate">{storeLabel}</span>
          </span>
          <span className="block text-xs text-slate-500 mt-2">MyDavaOnline</span>
        </button>

        <nav aria-label="Setup steps" className="flex-1 px-4 py-6 overflow-y-auto">
          <ol className="space-y-1">
            {navItems.map((item, idx) => {
              const isActive = activeTab === item.id;
              const isPast = idx < activeIndex;
              return (
                <li key={item.id} className="relative">
                  {idx < navItems.length - 1 && (
                    <span aria-hidden="true" className={`absolute left-[22px] top-10 bottom-[-6px] w-0.5 ${isPast ? 'bg-teal-600' : 'bg-slate-200'}`} />
                  )}
                  <button type="button" onClick={() => openTab(item.id)}
                    className={`relative w-full flex items-start gap-3 px-2.5 py-2.5 rounded-lg text-left transition-colors ${isActive ? 'bg-teal-50/90 text-teal-950' : 'text-slate-700 hover:bg-slate-50'}`}>
                    <span className={`relative z-10 w-6 h-6 rounded-full text-xs font-mono tabular-nums font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                      isActive ? 'bg-teal-700 text-white ring-4 ring-teal-100' : isPast ? 'bg-teal-100 text-teal-800 border border-teal-300' : 'bg-white text-slate-500 border border-slate-300'}`}>
                      {item.step}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-sm leading-tight truncate ${isActive ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{item.label}</span>
                      <span className="block text-[11px] text-slate-500 mt-0.5 truncate">{item.subtitle}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="mx-4 mb-3 p-3 bg-teal-50 border border-teal-200 rounded-xl text-sm text-teal-950">
          <p>{T('Want us to set it up or connect billing software? / सेटअप या बिलिंग सॉफ्टवेयर जोड़ना है?')}</p>
          <a href={HELP_FORM} target="_blank" rel="noopener" className="font-semibold underline">{T('Contact us / संपर्क करें')}</a>
        </div>
        <div className="p-4 border-t border-slate-200 text-xs space-y-1.5">
          <p className="text-slate-500 truncate">
            {statePreset.authorityShort} · {profile.storeType === 'hospital' ? T('Hospital / अस्पताल') : T('Retail / रिटेल')}
          </p>
          {email && (
            <p className="flex items-center justify-between gap-2">
              <span className="truncate text-slate-600">{email}</span>
              <button type="button" onClick={logOut} className="underline text-slate-600 shrink-0">{T('Sign out / साइन आउट')}</button>
            </p>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <div className="no-print sticky top-0 z-20">
          <LocalBar />
          <header className="bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm min-w-0 flex-1">
              <button type="button" onClick={goHome} className="lg:hidden font-display font-bold text-slate-900 truncate max-w-[40%]">{storeLabel}</button>
              <span className="lg:hidden text-slate-300" aria-hidden="true">·</span>
              <span className="hidden lg:inline font-medium text-slate-900 truncate">{T(`Step ${activeItem.step} of 4 / चरण ${activeItem.step}/4`)} · {activeItem.label}</span>
              <select value={activeTab} onChange={(e) => openTab(e.target.value as ActiveTab)}
                className="lg:hidden min-w-0 flex-1 font-medium text-slate-900 bg-transparent border-0 p-0 text-sm">
                {navItems.map((n) => (
                  <option key={n.id} value={n.id} disabled={!canOpen(n.id)}>{n.step}. {n.label}</option>
                ))}
              </select>
            </div>
            {saveMsg && (
              <span className={`hidden sm:inline text-xs whitespace-nowrap ${saveOk ? 'text-slate-500' : 'text-red-600 font-semibold'}`}>{T(saveMsg)}</span>
            )}
            <LangSwitch />
          </header>
          {saveMsg && !saveOk && (
            <p className="sm:hidden bg-red-50 text-red-700 text-xs font-semibold px-4 py-1.5">{T(saveMsg)}</p>
          )}
        </div>
        <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-8 py-2.5">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-teal-600 transition-all" style={{ width: `${progressPct}%` }} />
          </div>
          <p className="text-xs text-slate-600 mt-1.5">{progressPct}% · {progressHint}</p>
        </div>
        {profile.storeName && (
          <UpdateDueBanner storeName={profile.storeName} lastUpdatedIso={profile.lastUpdatedIso} onUpdate={() => openTab('stock')} />
        )}

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 pb-28 min-w-0" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {activeTab === 'setup' && (
            <StoreSetupForm showErrors={showErrors} profile={profile} onChange={setProfile}
              onFillSample={handleFillSample} onClearFields={handleClearFields}
              onGoToStock={() => openTab('stock')} onGoToPortal={() => setActiveTab('portal')} />
          )}
          {activeTab === 'stock' && (
            <StockSheetEditor storeType={profile.storeType} storeName={storeLabel} lastUpdatedIso={profile.lastUpdatedIso}
              medicines={medicines} onChangeMedicines={handleChangeMedicines} onMarkVerifiedToday={handleMarkVerifiedToday} />
          )}
          {activeTab === 'portal' && (missing1.length > 0 || !done2) && (
            <div className="no-print mb-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 space-y-2">
              {missing1.length > 0 && (
                <p>⚠ {T('Missing / बाकी')}: {missing1.join(', ')}{' '}
                  <button type="button" onClick={() => openTab('setup')} className="font-semibold underline">{T('Fix in step 1 / चरण 1 में भरें')}</button></p>
              )}
              {!done2 && (
                <p>⚠ {T(`Add ${5 - realCount} more medicine(s) / ${5 - realCount} और दवा जोड़ें`)}{' '}
                  <button type="button" onClick={() => openTab('stock')} className="font-semibold underline">{T('Go to step 2 / चरण 2 पर जाएं')}</button></p>
              )}
            </div>
          )}
          {activeTab === 'portal' && (
            <PublicPortalPreview profile={profile} medicines={medicines} />
          )}
          {activeTab === 'standee' && (
            <QrStandeeAndPlans profile={profile} portalUrl={livePreviewUrl} medicines={medicines}
              readyIssue={!done1 ? 'step1' : !done2 ? 'step2' : ''}
              onGoStep={(n) => openTab(n === 1 ? 'setup' : 'stock')}
              onChangeSiteUrl={(url) => setProfile((p) => ({ ...p, customDomain: url }))}
              onSaveSlug={(slug) => setProfile((p) => ({ ...p, shortSlug: slug }))}
              medicineCount={medicines.length} />
          )}
          <DisclaimerLine className="mt-10" />
        </main>
        <div className="no-print sticky bottom-0 z-10 bg-white/95 border-t border-slate-200 px-4 sm:px-8 py-3">
          {blockedMsg && navItems[activeIndex + 1] && !canOpen(navItems[activeIndex + 1].id) && (
            <p className="text-sm font-semibold text-red-600 mb-2">⚠ {blockedMsg}</p>
          )}
          <div className="flex items-center justify-between gap-3">
            <button type="button" disabled={activeIndex === 0} onClick={goBack}
              className="px-5 py-3 text-base font-medium text-slate-700 bg-white border border-slate-300 rounded-xl">
              ← {T('Back / पीछे')}
            </button>
            {activeIndex < navItems.length - 1 ? (
              <button type="button" onClick={goNext}
                className="px-6 py-3 text-base font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800">
                {T('Next / आगे')} →
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

const swipeRef: { current: { x: number; y: number; ok: boolean } | null } = { current: null };

function cleanText(v: unknown) {
  return typeof v === 'string' && !v.startsWith('data:')
    ? v.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim()
    : v;
}
function cleanProfile(p: StoreProfile): StoreProfile {
  const out: any = {};
  Object.entries(p).forEach(([k, v]) => { out[k] = cleanText(v); });
  return out;
}
