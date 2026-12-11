import { publicLink } from './ShortLinkBox';
import React, { useMemo, useState } from 'react';
import {
  Search,
  Smartphone,
  Monitor,
  Columns2,
  Maximize2,
  Minimize2,
  ShieldCheck,
  UserCheck,
  MapPin,
  Clock,
  Phone,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
} from 'lucide-react';
import {
  getMedicineFormBadge,
  getStatusRowClass,
  MedicineItem,
  PORTAL_COPY,
  PortalLanguage,
  STATE_PRESETS,
  StockStatus,
  StoreProfile,
} from '../types/pharmacy';
import { getGoogleSiteUrl } from './StoreSetupForm';
import { setUiLang, useUiLang } from './uiLanguage';
import { DisclaimerModal } from './AppChrome';
import { buildShareText, shareWhatsApp } from './shareText';
import { FORM_NAME } from '../types/pharmacy';
import { HelpBox, HELP_STEP3 } from './HelpBox';

interface PublicPortalPreviewProps {
  profile: StoreProfile;
  medicines: MedicineItem[];
  standalone?: boolean;
  onExitStandalone?: () => void;
}

export const PublicPortalPreview: React.FC<PublicPortalPreviewProps> = ({
  profile,
  medicines,
  standalone = false,
  onExitStandalone,
}) => {
  const lang: PortalLanguage = useUiLang();
  const setLang = (l: PortalLanguage) => setUiLang(l);
  const isPhone = typeof window !== 'undefined' && window.innerWidth < 768;
  const [deviceMode, setDeviceMode] = useState<'both' | 'desktop' | 'mobile'>(
    standalone || !isPhone ? 'desktop' : 'mobile'
  );
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all');
  const [imgFailed, setImgFailed] = useState(false);
  const [addrOpen, setAddrOpen] = useState(false);
  const detailRows = [profile.drugLicenseNumbers, profile.licenseHolderName, profile.address, profile.storePhone, profile.storeHours]
    .filter((v) => String(v || '').trim());

  const copy = PORTAL_COPY[lang];
  const preset = STATE_PRESETS[profile.statePreset];
  const isHospital = profile.storeType === 'hospital';

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        item.brandName.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q)
      );
    });
  }, [medicines, search, statusFilter]);

  const formattedUpdated = useMemo(() => {
    return new Date(profile.lastUpdatedIso).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, [profile.lastUpdatedIso, lang]);

  const displayDomain = profile.customDomain?.trim()
    ? `https://${profile.customDomain.trim().replace(/^https?:\/\//, '')}`
    : getGoogleSiteUrl(profile.storeName, profile.drugLicenseNumbers);

  const renderStatusBadge = (item: MedicineItem) => {
    if (item.status === 'In Stock') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {copy.inStock} ({item.quantity})
        </span>
      );
    }
    if (item.status === 'Low Stock') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {copy.lowStock} ({item.quantity})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        {copy.outOfStock}
      </span>
    );
  };

  const renderPortal = (isCompact: boolean, fullBleed = false) => {
    const innerWidth = fullBleed ? 'max-w-7xl mx-auto px-4 sm:px-8 lg:px-10' : '';

    return (
      <div
        className={
          fullBleed
            ? 'w-full bg-slate-50 min-h-[calc(100vh-49px)] flex flex-col'
            : 'w-full bg-white border border-slate-200 rounded-xl overflow-hidden'
        }
      >
        {/* Authority Header */}
        <div
          className={`bg-teal-800 text-white ${
            fullBleed ? 'py-6 sm:py-8' : isCompact ? 'px-4 py-4' : 'px-6 py-6'
          }`}
        >
          <div className={innerWidth}>
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="flex items-start gap-2 text-xs sm:text-sm font-medium text-teal-100 min-w-0">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-snug">
                  {lang === 'hi' ? `${preset.authorityShort} दिशानिर्देशों के अनुसार` : `As per ${preset.authorityShort} guidelines`}
                </span>
              </div>

              <div className="flex items-center gap-0.5 p-0.5 bg-teal-900/70 rounded-lg border border-teal-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    lang === 'en' ? 'bg-white text-teal-900' : 'text-teal-100 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('hi')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    lang === 'hi' ? 'bg-white text-teal-900' : 'text-teal-100 hover:text-white'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            <div className="lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start">
            <div className="min-w-0">
            <div className="flex items-center gap-4">
              {profile.pharmacistPhotoUrl && !imgFailed && (
                <img src={profile.pharmacistPhotoUrl} alt={profile.pharmacistName || ''}
                  referrerPolicy="no-referrer" onError={() => setImgFailed(true)}
                  className="w-24 h-24 rounded-full object-cover border-4 border-white/80 shrink-0 bg-white" />
              )}
              <div className="min-w-0">
                <h2
                  className={`${
                    isCompact ? 'text-xl' : fullBleed ? 'text-2xl sm:text-3xl' : 'text-2xl'
                  } font-bold tracking-tight text-white break-words`}
                >
                  {profile.storeName}
                </h2>
                {profile.pharmacistName && (
                  <p className="text-sm text-white mt-1">
                    {copy.pharmacistSection}: <b>{profile.pharmacistName}</b>
                    {profile.pharmacistRegNo && <span className="block text-teal-100 text-xs">{copy.pharmacistReg}: {profile.pharmacistRegNo}</span>}
                  </p>
                )}
              </div>
            </div>

            <div
              className={`mt-2 text-xs sm:text-sm text-teal-100 ${
                isCompact ? 'space-y-1' : 'flex flex-wrap items-center gap-x-3 gap-y-1'
              }`}
            >
              <p>{isHospital ? copy.hospitalBadge : copy.retailBadge}</p>
              {!isCompact && <span aria-hidden="true" className="hidden sm:inline">·</span>}
              <p className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {copy.lastUpdated}: {formattedUpdated}
                </span>
              </p>
            </div>

            {publicLink(profile) && (
              <button type="button" onClick={() => shareWhatsApp(buildShareText(profile, medicines, lang))}
                className="no-print inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-white rounded-full">
                📤 {lang === 'hi' ? 'WhatsApp पर भेजें' : 'Share on WhatsApp'}
              </button>
            )}
            </div>
            {!isCompact && detailRows.length > 0 && (
              <dl className="mt-4 lg:mt-0 bg-white/10 rounded-xl p-4 text-sm text-white grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {[
                  [copy.licenseNumbers, profile.drugLicenseNumbers],
                  [copy.licenseHolder, profile.licenseHolderName],
                  [copy.premisesAddress, profile.address],
                  [copy.storePhoneLabel, profile.storePhone],
                  [copy.storeHoursLabel, profile.storeHours],
                ].filter(([, v]) => String(v || '').trim()).map(([k, v]) => (
                  <div key={k} className={k === copy.premisesAddress ? 'sm:col-span-2' : ''}>
                    <dt className="text-xs text-teal-100">{k}</dt>
                    <dd onClick={() => setAddrOpen(!addrOpen)}
                      className={`font-medium break-words ${k === copy.premisesAddress && !addrOpen ? 'line-clamp-3 cursor-pointer' : ''}`}>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className={fullBleed ? `${innerWidth} w-full py-6 sm:py-8 space-y-6 flex-1` : ''}>
          {/* Store License & Pharmacist Grid */}
          <div
            className={`${!isCompact ? 'hidden ' : ''}${
              fullBleed
                ? 'bg-white border border-slate-200 rounded-xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6'
                : `border-b border-slate-200 bg-slate-50/40 grid grid-cols-1 gap-5 ${
                    isCompact ? 'p-4' : 'p-6 lg:grid-cols-12 lg:gap-6'
                  }`
            }`}
          >
            {/* License & Address */}
            <div className={isCompact ? 'space-y-3.5' : 'lg:col-span-12 space-y-4'}>
              <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                {copy.licenseSection}
              </h3>

              <dl
                className={`grid grid-cols-1 gap-4 text-sm ${
                  isCompact ? '' : 'sm:grid-cols-2'
                }`}
              >
                <div>
                  <dt className="text-xs text-slate-500">{copy.licenseHolder}</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {profile.licenseHolderName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{copy.licenseNumbers}</dt>
                  <dd className="font-mono text-xs sm:text-sm font-medium text-slate-900 mt-0.5 break-words leading-relaxed">
                    {profile.drugLicenseNumbers || 'Form 20 / Form 21 not entered'}
                  </dd>
                </div>
                <div className={isCompact ? '' : 'sm:col-span-2'}>
                  <dt className="text-xs text-slate-500">{copy.premisesAddress}</dt>
                  <dd className="text-slate-700 mt-0.5 flex items-start gap-1.5 text-xs sm:text-sm leading-relaxed">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>{profile.address || 'Enter shop address in Store Setup'}</span>
                  </dd>
                </div>
                {profile.storePhone?.trim() && (
                  <div>
                    <dt className="text-xs text-slate-500">{copy.storePhoneLabel}</dt>
                    <dd className="text-slate-800 mt-0.5 flex items-center gap-1.5 text-xs sm:text-sm font-mono">
                      <Phone className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                      <span>{profile.storePhone.trim()}</span>
                    </dd>
                  </div>
                )}
                {profile.storeHours?.trim() && (
                  <div>
                    <dt className="text-xs text-slate-500">{copy.storeHoursLabel}</dt>
                    <dd className="text-slate-700 mt-0.5 flex items-center gap-1.5 text-xs sm:text-sm">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{profile.storeHours.trim()}</span>
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Registered Pharmacist */}
            <div className="hidden">
              <div
                className={`${
                  isCompact ? 'w-16 h-16' : 'w-20 h-20'
                } rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center`}
              >
                {profile.pharmacistPhotoUrl && !imgFailed ? (
                  <img
                    src={profile.pharmacistPhotoUrl}
                    alt={profile.pharmacistName || 'Registered Pharmacist'}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserCheck className="w-7 h-7 text-slate-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-teal-700 leading-tight">
                  {copy.pharmacistSection}
                </p>
                <p className="text-sm sm:text-base font-semibold text-slate-900 mt-1 truncate">
                  {profile.pharmacistName}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 break-words">
                  {copy.pharmacistReg}:{' '}
                  <span className="font-mono font-medium text-slate-800">
                    {profile.pharmacistRegNo || 'To be updated'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Inventory Section */}
          <div
            className={`${
              fullBleed
                ? 'bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4'
                : `${isCompact ? 'p-4' : 'p-6'} space-y-4`
            }`}
          >
            <div
              className={`flex flex-col gap-3 ${
                isCompact ? '' : 'md:flex-row md:items-center md:justify-between'
              }`}
            >
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  {copy.inventorySection}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {filteredMedicines.length} {copy.itemsShown}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg w-full md:w-auto">
                {(
                  [
                    { key: 'all', label: `${lang === 'hi' ? 'सभी' : 'All'} ${medicines.length}` },
                    { key: 'In Stock', label: `${lang === 'hi' ? 'उपलब्ध' : 'In stock'} ${medicines.filter((m) => m.status === 'In Stock').length}` },
                    { key: 'Low Stock', label: `${lang === 'hi' ? 'कम' : 'Low'} ${medicines.filter((m) => m.status === 'Low Stock').length}` },
                    { key: 'Out of Stock', label: `${lang === 'hi' ? 'खत्म' : 'Out'} ${medicines.filter((m) => m.status === 'Out of Stock').length}` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-1.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap text-center ${
                      statusFilter === tab.key
                        ? 'bg-teal-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Mobile Card List */}
            <div
              className={`${
                isCompact ? 'block' : 'sm:hidden'
              } border border-slate-200 rounded-lg divide-y divide-slate-100`}
            >
              {filteredMedicines.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-slate-500">
                  {copy.noResults}
                </div>
              ) : (
                filteredMedicines.map((item, idx) => {
                  const formBadge = getMedicineFormBadge(item.brandName, item.packSize);
                  return (
                  <div key={item.id} className={`p-3.5 space-y-1 ${getStatusRowClass(item.status)}`}>
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      <span className="text-slate-400 font-normal tabular-nums mr-1.5">{idx + 1}.</span>{item.brandName}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-600 min-w-0">
                        {[FORM_NAME[formBadge.code]?.[lang], item.manufacturer, item.packSize].filter((v) => String(v || '').trim()).join(' · ')}
                      </p>
                      <span className="shrink-0">{renderStatusBadge(item)}</span>
                    </div>
                    {isHospital && (
                      <p className="text-xs text-slate-600 font-mono tabular-nums">
                        {item.genericName && <span className="font-sans">{item.genericName} · </span>}
                        PTR ₹{item.ptrPrice.toFixed(2)} · <strong className="text-slate-900">PTC ₹{item.ptcPrice.toFixed(2)}</strong>
                      </p>
                    )}
                  </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View */}
            {!isCompact && (
              <div className="hidden sm:block overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                      <th className="py-3 pl-4 pr-1 w-8">#</th>
                      <th className="py-3 px-4">{copy.colMedicine}</th>
                      {isHospital && <th className="py-3 px-4">{copy.colGeneric}</th>}
                      <th className="py-3 px-4">{copy.colCompany}</th>
                      <th className="py-3 px-4">{copy.colPack}</th>
                      <th className="py-3 px-4">{copy.colStatus}</th>
                      {isHospital && (
                        <>
                          <th className="py-3 px-4 text-right">{copy.colPtr}</th>
                          <th className="py-3 px-4 text-right">{copy.colPtc}</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredMedicines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isHospital ? 8 : 6}
                          className="py-10 px-4 text-center text-slate-500 text-sm"
                        >
                          {copy.noResults}
                        </td>
                      </tr>
                    ) : (
                      filteredMedicines.map((item, idx) => {
                        const formBadge = getMedicineFormBadge(item.brandName, item.packSize);
                        return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${getStatusRowClass(item.status)}`}
                        >
                          <td className="py-3 pl-4 pr-1 text-slate-400 tabular-nums">{idx + 1}</td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-block px-1.5 py-0.5 text-[10px] font-bold font-mono rounded border shrink-0 ${formBadge.classes}`}
                              >
                                {formBadge.code}
                              </span>
                              <span>{item.brandName}</span>
                            </div>
                          </td>
                          {isHospital && (
                            <td className="py-3 px-4 text-slate-600">{item.genericName}</td>
                          )}
                          <td className="py-3 px-4 text-slate-600">{item.manufacturer}</td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                            {item.packSize}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {renderStatusBadge(item)}
                          </td>
                          {isHospital && (
                            <>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                                ₹{item.ptrPrice.toFixed(2)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                                ₹{item.ptcPrice.toFixed(2)}
                              </td>
                            </>
                          )}
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className={`bg-white border-t border-slate-200 text-xs text-slate-500 ${
            fullBleed ? 'py-4' : isCompact ? 'px-4 py-3' : 'px-6 py-4'
          }`}
        >
          <div
            className={`${innerWidth} flex flex-col gap-1.5`}
          >
            <a href="https://mydavaonline.github.io/" target="_blank" rel="noopener"
              className="no-print font-semibold text-teal-700">{lang === 'hi' ? 'MyDavaOnline से बना · अपना मुफ्त पेज बनाएं →' : 'Made with MyDavaOnline · Make your free page →'}</a>
            <span>
              {lang === 'hi' ? 'स्वतंत्र मुफ्त टूल, सरकारी सेवा नहीं। जानकारी स्टोर मालिक की है।' : 'Independent free tool, not a government service. Details are by the store owner.'}{' '}
              <button type="button" onClick={() => setShowDisclaimer(true)} className="no-print underline">{lang === 'hi' ? 'अस्वीकरण' : 'Disclaimer'}</button>
              {' · '}<a href="/about/terms.html" target="_blank" rel="noopener" className="no-print underline">{lang === 'hi' ? 'शर्तें' : 'Terms'}</a>
              {' · '}<a href="/about/privacy.html" target="_blank" rel="noopener" className="no-print underline">{lang === 'hi' ? 'प्राइवेसी' : 'Privacy'}</a>
            </span>
          </div>
        </div>
      </div>
    );
  };

  if (standalone) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {showDisclaimer && <DisclaimerModal onClose={() => setShowDisclaimer(false)} />}
        {onExitStandalone && (
          <div className="bg-white border-b border-slate-200 px-4 sm:px-8 lg:px-10 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 truncate">
              Live Public Pharmacy Website Preview · {displayDomain}
            </span>
            <button
              type="button"
              onClick={onExitStandalone}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Back to Store Builder
            </button>
          </div>
        )}
        {renderPortal(false, true)}
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {showDisclaimer && <DisclaimerModal onClose={() => setShowDisclaimer(false)} />}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-teal-700 tracking-wide">
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            {lang === 'hi' ? 'अपनी जानकारी जांचें' : 'Check your details'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {lang === 'hi' ? 'QR स्कैन करने पर ग्राहक यही पेज देखेंगे। आगे: लिंक और QR।' : 'Customers see this page when they scan your QR. Next: get your link and QR.'}
          </p>
        </div>

        <div className="hidden md:flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              style={{ display: 'none' }}
              onClick={() => setDeviceMode('both')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                deviceMode === 'both'
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              Both Views
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                deviceMode === 'desktop'
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Computer / कंप्यूटर
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                deviceMode === 'mobile'
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Phone / फोन
            </button>
          </div>

          {onExitStandalone && (
            <button
              type="button"
              onClick={onExitStandalone}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Open full view
            </button>
          )}
        </div>
      </div>

      <HelpBox {...HELP_STEP3} />
      {/* Preview Frames: Desktop gets full width instead of being cramped */}
      {deviceMode === 'both' ? (
        <div className="space-y-8">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">
                Desktop Website View (Full Width)
              </span>
              <span className="font-mono truncate max-w-md">{displayDomain}</span>
            </div>
            {renderPortal(false, false)}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <p className="text-xs font-medium text-slate-700">
              Mobile QR Scan View (390px Phone Screen)
            </p>
            <div className="flex justify-start">
              <div className="w-full max-w-[396px] border-[8px] border-slate-900 rounded-[28px] bg-slate-900 p-1 shadow-sm">
                <div className="rounded-[20px] overflow-hidden bg-white">
                  {renderPortal(true, false)}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : isPhone ? (
        renderPortal(true, false)
      ) : deviceMode === 'mobile' ? (
        <div className="flex justify-center">
          <div className="w-full max-w-[396px] border-[8px] border-slate-900 rounded-[28px] bg-slate-900 p-1 shadow-sm">
            <div className="rounded-[20px] overflow-hidden bg-white">
              {renderPortal(true, false)}
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full">{renderPortal(false, false)}</div>
      )}
    </div>
  );
};
