import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Printer,
  ExternalLink,
} from 'lucide-react';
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
import { watchUiLanguage, type UiLang } from './components/uiLanguage';

type ActiveTab = 'setup' | 'stock' | 'portal' | 'standee';



export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('setup');
  const [standalonePublic, setStandalonePublic] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const w = window as any;
    const emptyStore = !w.__DATA__?.profile?.storeName;
    return w.__VIEW__ === 'public' && !(w.__IS_OWNER__ && emptyStore);
  });

  const canEdit = !!(window as any).__IS_OWNER__;
  const [uiLang, setUiLang] = useState<UiLang>(() => {
    try { return (localStorage.getItem('mdo_ui_lang') as UiLang) || 'en'; } catch { return 'en'; }
  });
  useEffect(() => {
    try { localStorage.setItem('mdo_ui_lang', uiLang); } catch {}
    if (!canEdit) return;
    return watchUiLanguage(uiLang);
  }, [uiLang]);
  const [profile, setProfile] = useState<StoreProfile>(() => {
    try {
      const p = (window as any).__DATA__?.profile;
      if (p) return { ...EMPTY_STORE_PROFILE, ...p };
    } catch {
      // Ignore storage errors
    }
    return EMPTY_STORE_PROFILE;
  });

  const [medicines, setMedicines] = useState<MedicineItem[]>(() => {
    try {
      const m = (window as any).__DATA__?.medicines;
      if (m && m.length) return m;
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [saveMsg, setSaveMsg] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [blockedMsg, setBlockedMsg] = useState('');
  const [showAbout, setShowAbout] = useState(false);
  const firstRun = React.useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (standalonePublic || !canEdit) return;
    if ((window as any).__DEMO__) {
      try {
        localStorage.setItem('mdo_demo', JSON.stringify({ profile: cleanProfile(profile), medicines }));
        setSaveMsg('Saved on this device ✓ / इस डिवाइस पर सेव');
      } catch {
        setSaveMsg('Not saved: browser storage is full');
      }
      return;
    }
    const gs = (window as any).google?.script?.run;
    if (!gs) return;
    setSaveMsg('Saving… / सेव हो रहा है…');
    const t = setTimeout(() => {
      gs.withSuccessHandler(() => setSaveMsg('Saved ✓ / सेव हो गया ✓'), setTimeout(() => setSaveMsg((m) => (m.startsWith('Saved') ? '' : m)), 3000))
        .withFailureHandler((e: Error) => setSaveMsg('Not saved: ' + e.message))
        .saveAll(cleanProfile(profile), medicines);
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
      <><DemoBar />{canEdit && (
        <div className="no-print sticky top-0 z-40 bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
          <span>You're the store owner / आप स्टोर मालिक हैं</span>
          <button type="button" onClick={() => setStandalonePublic(false)}
            className="px-4 py-1.5 font-semibold bg-teal-600 rounded-lg whitespace-nowrap">✏️ Edit your store</button>
        </div>
      )}{canEdit && <HelpButton onGuide={() => {}} />}<PublicPortalPreview
        profile={profile}
        medicines={medicines}
        standalone
        onExitStandalone={true ? undefined : () => {
          setStandalonePublic(false);
          if (typeof window !== 'undefined') {

          }
        }}
      /></>
    );
  }

  const navItems: Array<{
    id: ActiveTab;
    step: number;
    label: string;
    subtitle: string;
  }> = [
    {
      id: 'setup',
      step: 1,
      label: 'Store Setup',
      subtitle: 'Store & pharmacist details',
    },
    {
      id: 'stock',
      step: 2,
      label: 'Weekly Stock',
      subtitle: `${medicines.length} medicines`,
    },
    {
      id: 'portal',
      step: 3,
      label: 'Public Webpage',
      subtitle: 'Desktop & mobile view',
    },
    {
      id: 'standee',
      step: 4,
      label: 'QR Poster / QR पोस्टर',
      subtitle: 'Print for your counter',
    },
  ];

  const done1 = !!(profile.storeName && profile.drugLicenseNumbers && profile.address &&
    profile.licenseHolderName && profile.pharmacistName && profile.pharmacistRegNo && profile.pharmacistPhotoUrl);
  const realCount = medicines.filter((m) => !isSampleId(m.id)).length;
  const done2 = realCount >= 5;
  const canOpen = (id: ActiveTab) =>
    id === 'setup' || (id === 'stock' ? done1 : done1 && done2);
  const openTab = (id: ActiveTab) => { if (canOpen(id)) { setActiveTab(id); setShowErrors(false); setBlockedMsg(''); window.scrollTo(0, 0); } };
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
  const swipeStart = swipeRef;
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const ok = !(e.target as HTMLElement).closest('input,textarea,select,table,.overflow-x-auto');
    swipeStart.current = { x: t.clientX, y: t.clientY, ok };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const st = swipeStart.current; swipeStart.current = null;
    if (!st || !st.ok) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dx) < 90 || Math.abs(dy) > 60) return;
    if (dx < 0) goNext(); else goBack();
  };

  const progressPct = (done1 ? 50 : 0) + (done2 ? 50 : Math.min(realCount, 5) * 10 * (done1 ? 1 : 0));
  const progressHint = !done1
    ? 'Step 1: fill store & pharmacist details / स्टोर व फार्मासिस्ट की जानकारी भरें'
    : !done2
    ? `Step 2: add ${5 - realCount} more medicine(s) / ${5 - realCount} और दवा जोड़ें`
    : 'All set — preview and print your QR ✓ / सब तैयार ✓';
  const activeIndex = navItems.findIndex((n) => n.id === activeTab);
  const activeItem = navItems[activeIndex] ?? navItems[0];
  const activeNavLabel = `Step ${activeItem.step} of 4 · ${activeItem.label}`;
  const statePreset = STATE_PRESETS[profile.statePreset];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <HelpButton onGuide={() => setShowAbout(true)} />
      {showAbout && <AboutPage onClose={() => setShowAbout(false)} />}
      {/* Desktop Left Workspace Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="px-5 py-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              MyDavaOnline
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            4 Simple Steps to Go Live
          </p>
        </div>

        <nav aria-label="Setup steps" className="flex-1 px-4 py-6">
          <ol className="space-y-1">
            {navItems.map((item, idx) => {
              const isActive = activeTab === item.id;
              const isPast = idx < activeIndex;
              const isLast = idx === navItems.length - 1;

              return (
                <li key={item.id} className="relative">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[22px] top-10 bottom-[-6px] w-0.5 ${
                        isPast ? 'bg-teal-600' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => openTab(item.id)}
                    className={`relative w-full flex items-start gap-3 px-2.5 py-2.5 rounded-lg text-left transition-colors ${
                      isActive
                        ? 'bg-teal-50/90 text-teal-950'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`relative z-10 w-6 h-6 rounded-full text-xs font-mono tabular-nums font-semibold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isActive
                          ? 'bg-teal-700 text-white ring-4 ring-teal-100'
                          : isPast
                          ? 'bg-teal-100 text-teal-800 border border-teal-300'
                          : 'bg-white text-slate-500 border border-slate-300'
                      }`}
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm leading-tight truncate ${
                          isActive ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <button type="button" onClick={() => setShowAbout(true)}
          className="mx-4 mb-2 text-left text-sm text-slate-600 hover:text-teal-700">ℹ️ About MyDavaOnline / जानकारी</button>
        <div className="p-4 border-t border-slate-200 text-xs space-y-1.5">
          <p className="font-medium text-slate-800 truncate">
            {profile.storeName || 'New Medical Store'}
          </p>
          <p className="text-slate-500 truncate">
            {statePreset.authorityShort} ·{' '}
            {profile.storeType === 'hospital' ? 'Hospital Mode' : 'Retail Mode'}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <DemoBar />
        {/* Top Bar Contract: Breadcrumb on Left, 1-2 Actions on Right */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="lg:hidden font-display font-bold text-slate-900 whitespace-nowrap">
              MyDavaOnline
            </span>
            <span className="lg:hidden text-slate-300" aria-hidden="true">/</span>
            <span className="hidden lg:inline text-slate-500 whitespace-nowrap">
              Pharmacy Builder
            </span>
            <span className="hidden lg:inline text-slate-300" aria-hidden="true">/</span>
            <span className="hidden lg:inline font-medium text-slate-900 truncate">{activeNavLabel}</span>
            <select value={activeTab} onChange={(e) => openTab(e.target.value as ActiveTab)}
              className="lg:hidden min-w-0 flex-1 font-medium text-slate-900 bg-transparent border-0 p-0 text-sm">
              {navItems.map((n) => (
                <option key={n.id} value={n.id} disabled={!canOpen(n.id)}>Step {n.step} of 4 · {n.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden text-xs font-semibold shrink-0">
            {(['en', 'hi'] as const).map((l) => (
              <button key={l} type="button" onClick={() => setUiLang(l)}
                className={`px-2.5 py-1.5 ${uiLang === l ? 'bg-teal-700 text-white' : 'text-slate-600 bg-white'}`}>
                {l === 'en' ? 'EN' : 'हिंदी'}
              </button>
            ))}
          </div>
          {saveMsg && (
            <span className={`text-xs whitespace-nowrap ${saveMsg.startsWith('Not') ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>{saveMsg}</span>
          )}

        </header>
        <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-8 py-2.5">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-teal-600 transition-all" style={{ width: `${progressPct}%` }} />
          </div>
          <p className="text-xs text-slate-600 mt-1.5 truncate">{progressPct}% · {progressHint}</p>
        </div>

        {/* Viewport Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 min-w-0" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {activeTab === 'setup' && (
            <StoreSetupForm
              showErrors={showErrors}
              profile={profile}
              onChange={setProfile}
              onFillSample={handleFillSample}
              onClearFields={handleClearFields}
              onGoToStock={() => openTab('stock')}
              onGoToPortal={() => setActiveTab('portal')}
            />
          )}

          {activeTab === 'stock' && (
            <StockSheetEditor
              storeType={profile.storeType}
              lastUpdatedIso={profile.lastUpdatedIso}
              medicines={medicines}
              onChangeMedicines={handleChangeMedicines}
              onMarkVerifiedToday={handleMarkVerifiedToday}
            />
          )}

          {activeTab === 'portal' && (
            <PublicPortalPreview
              profile={profile}
              medicines={medicines}
              onExitStandalone={() => setStandalonePublic(true)}
            />
          )}

          {activeTab === 'standee' && (
            <QrStandeeAndPlans
              profile={profile}
              portalUrl={livePreviewUrl}
              onChangeSiteUrl={(url) => setProfile((p) => ({ ...p, customDomain: url }))}
              onSaveSlug={(slug) => setProfile((p) => ({ ...p, shortSlug: slug }))}
              medicineCount={medicines.length}
            />
          )}
        </main>
        <div className="no-print sticky bottom-0 z-10 bg-white/95 border-t border-slate-200 px-4 sm:px-8 py-3">
          {blockedMsg && navItems[activeIndex + 1] && !canOpen(navItems[activeIndex + 1].id) && (
            <p className="text-sm font-semibold text-red-600 mb-2">⚠ {blockedMsg}</p>
          )}
          <div className="flex items-center justify-between gap-3">
            <button type="button" disabled={activeIndex === 0} onClick={goBack}
              className="px-5 py-3 text-base font-medium text-slate-700 bg-white border border-slate-300 rounded-xl">
              ← Back
            </button>
            {activeIndex < navItems.length - 1 ? (
              <button type="button" onClick={goNext}
                className="px-6 py-3 text-base font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800">
                Next →<span className="hidden sm:inline"> {navItems[activeIndex + 1].label}</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

const HELP_LINK = 'https://docs.google.com/forms/d/e/1FAIpQLSdB0bL7idBo5jEnumB6RQzQyG17g8YJCfg775MS0XWXm-tWvw/viewform';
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

function HelpButton({ onGuide }: { onGuide: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="no-print fixed right-4 bottom-28 sm:bottom-24 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden text-sm">
          <button type="button" onClick={() => { setOpen(false); onGuide(); }}
            className="block w-full text-left px-4 py-3 hover:bg-slate-50">📖 Guide / गाइड</button>
          <a href={HELP_LINK} target="_blank" rel="noopener" onClick={() => setOpen(false)}
            className="block px-4 py-3 border-t border-slate-100 hover:bg-slate-50">💬 Contact us / संपर्क करें</a>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)}
        className="bg-slate-800 text-white text-sm font-semibold px-4 py-3 rounded-full shadow-lg">
        {open ? '✕ Close' : '💬 Help / मदद'}
      </button>
    </div>
  );
}

function AboutPage({ onClose }: { onClose: () => void }) {
  const share = `https://wa.me/?text=${encodeURIComponent('MyDavaOnline — free pharmacy website & QR poster for the UP FSDA rule. Get it here: https://github.com/PankajKukreti/MyDavaOnline')}`;
  return (
    <div className="no-print fixed inset-0 z-[60] bg-slate-900/50 flex items-end sm:items-center justify-center sm:p-6" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-6 space-y-4 text-sm text-slate-700" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">About MyDavaOnline / जानकारी</h2>
          <button type="button" onClick={onClose} className="text-slate-500 text-xl px-2">✕</button>
        </div>
        <p><b>Why / क्यों:</b> UP FSDA asks every pharmacy to keep a public webpage with licence, pharmacist details and weekly stock, and a QR at the counter. / हर फार्मेसी को लाइसेंस, फार्मासिस्ट और साप्ताहिक स्टॉक का पब्लिक पेज और काउंटर पर QR रखना है।</p>
        <p><b>How / कैसे:</b></p>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Fill store &amp; pharmacist details. / स्टोर व फार्मासिस्ट की जानकारी भरें।</li>
          <li>Add at least 5 medicines. / कम से कम 5 दवाइयां जोड़ें।</li>
          <li>Check your public page. / अपना पब्लिक पेज देखें।</li>
          <li>Print the QR poster for your counter. / QR पोस्टर प्रिंट करें।</li>
        </ol>
        <p className="text-xs text-slate-500">MyDavaOnline is an independent free tool, not a government service. The store owner is responsible for all details. / यह स्वतंत्र मुफ्त टूल है, सरकारी सेवा नहीं।</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <a href={share} target="_blank" rel="noopener" className="flex-1 text-center px-4 py-3 font-semibold text-white bg-teal-700 rounded-xl">📤 Share with other chemists</a>
          <a href={HELP_LINK} target="_blank" rel="noopener" className="flex-1 text-center px-4 py-3 font-medium text-slate-700 border border-slate-300 rounded-xl">💬 Contact us</a>
        </div>
      </div>
    </div>
  );
}

const GITHUB_LINK = 'https://github.com/PankajKukreti/MyDavaOnline';
function DemoBar() {
  if (!(window as any).__DEMO__) return null;
  return (
    <div className="no-print bg-amber-100 text-amber-950 text-xs sm:text-sm px-4 py-2 flex items-center justify-between gap-3">
      <span>Demo · your details stay on this device only / डेमो · जानकारी सिर्फ आपके फोन में</span>
      <a href={GITHUB_LINK} target="_blank" rel="noopener" className="font-semibold underline whitespace-nowrap">Make your own free page →</a>
    </div>
  );
}
