import React, { useRef, useState } from 'react';
import {
  Upload,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  UserCheck,
  Building2,
  Store,
  Sparkles,
  Globe,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  DEFAULT_PHARMACIST_PHOTO,
  STATE_PRESETS,
  StatePresetId,
  StoreProfile,
  StoreType,
} from '../types/pharmacy';

interface StoreSetupFormProps {
  showErrors?: boolean;
  profile: StoreProfile;
  onChange: (updated: StoreProfile) => void;
  onFillSample: () => void;
  onClearFields: () => void;
  onGoToStock: () => void;
  onGoToPortal: () => void;
}

export function getGoogleSiteUrl(_storeName?: string, _lic?: string): string {
  return `${(window as any).__APP_URL__ || ''}`;
}
function _unusedOldSiteUrl(storeName: string, drugLicenseNumbers?: string): string {
  const slug = (storeName || 'your-pharmacy')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 34);

  const firstLic = (drugLicenseNumbers || '').split(/[·,]/)[0] || '';
  const cleanTokens = firstLic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .split('-')
    .filter(Boolean);
  const licSuffix = cleanTokens.length > 0 ? cleanTokens[cleanTokens.length - 1].slice(-6) : 'lic';

  return `https://sites.google.com/view/${slug || 'your-pharmacy'}-${licSuffix}`;
}

export const StoreSetupForm: React.FC<StoreSetupFormProps> = ({
  profile,
  onChange,
  onFillSample,
  onClearFields,
  onGoToStock,
  onGoToPortal,
  showErrors,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  const optionalFilledCount = [
    profile.licenseHolderName,
    profile.pharmacistName,
    profile.pharmacistRegNo,
    profile.storePhone,
    profile.storeHours,
    profile.customDomain,
  ].filter((val) => Boolean(val && val.trim())).length;

  const updateField = <K extends keyof StoreProfile>(key: K, value: StoreProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setPhotoBusy(true); setPhotoMsg('');
    const fail = () => { setPhotoBusy(false); setPhotoMsg("Couldn't use this photo. Try another. / यह फोटो नहीं लगी। दूसरी लगाएं।"); };
    const reader = new FileReader();
    reader.onerror = fail;
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSide = 240;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.7);
        setPhotoBusy(false);
        setPhotoError(false);
        updateField('pharmacistPhotoUrl', compressed);
      };
      img.onerror = fail;
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAndPreview = (e: React.FormEvent) => {
    e.preventDefault();
    onChange({ ...profile, lastUpdatedIso: new Date().toISOString() });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
    onGoToPortal();
  };

  const selectedState = STATE_PRESETS[profile.statePreset];
  const googleSiteUrl = getGoogleSiteUrl(profile.storeName, profile.drugLicenseNumbers);

  const bad = (v?: string) => !!showErrors && !String(v || '').trim();
  const errCls = (v?: string) => (bad(v) ? ' !border-red-500 ring-2 ring-red-200' : '');
  const ErrMsg = ({ v }: { v?: string }) =>
    bad(v) ? <p className="text-xs font-semibold text-red-600 mt-1">Required / ज़रूरी</p> : null;
  const Count = ({ v, max }: { v?: string; max: number }) => {
    const n = String(v || '').length;
    return (
      <p className={`text-xs mt-1 text-right ${n > max ? 'text-red-600 font-semibold' : 'text-slate-400'}`}>
        {n}/{max}{n > max ? ' · Too long, please shorten / छोटा करें' : ''}
      </p>
    );
  };
  const inputClass =
    'w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition-colors';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            {(profile.storeName || '').trim() ? `${profile.storeName.trim()}: details / ${profile.storeName.trim()}: जानकारी` : 'Store and pharmacist details / स्टोर और फार्मासिस्ट जानकारी'}
          </h1>
        </div>
        <div className="hidden">
          <button
            type="button"
            onClick={onFillSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Fill Sample Store
          </button>
          <button
            type="button"
            onClick={onClearFields}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      <details className="lg:hidden bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 text-sm text-teal-950">
        <summary className="font-semibold cursor-pointer">🚀 Go live in 5 minutes / 5 मिनट में लाइव</summary>
        <p className="pt-2">Fill all fields marked * / * वाली सभी जानकारी भरें</p>
        <p className="pt-2">Saves automatically ✓ / अपने आप सेव होता है ✓</p>
        <p className="pt-2">Photo: a clear face photo / फोटो: साफ चेहरे वाली</p>
      </details>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 space-y-6 lg:space-y-0">
      <form onSubmit={handleSaveAndPreview} className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {/* Field 1 & 2: State Rule + Store Type */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="state-preset" className="block text-sm font-medium text-slate-600">
              01. State rule / राज्य नियम
            </label>
            <p className="text-xs text-slate-400 mt-0.5 mb-2">
              Sets the notice on your page and QR poster. / आपके पेज और QR पोस्टर पर दिखेगा।
            </p>
            <select
              id="state-preset"
              value={profile.statePreset}
              onChange={(e) => updateField('statePreset', e.target.value as StatePresetId)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            >
              {Object.values(STATE_PRESETS).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.stateName} ({preset.authorityShort})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-2">
              {selectedState.authorityFull}
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-600">
              02. Pharmacy type / फार्मेसी प्रकार
            </span>
            <p className="text-xs text-slate-400 mt-0.5 mb-2">
              Hospital adds salt, PTR and PTC columns. / अस्पताल में सॉल्ट, PTR, PTC कॉलम जुड़ते हैं।
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              {(['retail', 'hospital'] as StoreType[]).map((type) => {
                const active = profile.storeType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateField('storeType', type)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 py-3 sm:py-2 text-sm sm:text-xs font-medium rounded-md transition-colors text-center leading-tight ${
                      active
                        ? 'bg-teal-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {type === 'retail' ? (
                      <Store className="w-5 h-5 sm:w-3.5 sm:h-3.5 shrink-0" />
                    ) : (
                      <Building2 className="w-5 h-5 sm:w-3.5 sm:h-3.5 shrink-0" />
                    )}
                    <span>{active ? '✓ ' : ''}{type === 'retail' ? 'Retail store / रिटेल स्टोर' : 'Hospital pharmacy / अस्पताल फार्मेसी'}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {profile.storeType === 'retail'
                ? 'Simple 4-column stock table (no PTR/PTC needed).'
                : 'Includes Manufacturer, Generic Salt, PTR & PTC prices.'}
            </p>
          </div>
        </div>

        {/* Core Required Details (Only 3 fields needed to go live) */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="store-name" className="block text-sm font-medium text-slate-600 mb-1.5">
                03. Store name / स्टोर का नाम <span className="text-teal-700">*</span>
              </label>
              <input
                id="store-name" maxLength={60}
                type="text"
                required
                value={profile.storeName}
                onChange={(e) => updateField('storeName', e.target.value)}
                placeholder="Store name / स्टोर का नाम"
                className={inputClass + errCls(profile.storeName)}
              />
              <ErrMsg v={profile.storeName} />
              <Count v={profile.storeName} max={60} />
            </div>

            <div>
              <label htmlFor="license-numbers" className="block text-sm font-medium text-slate-600 mb-1.5">
                04. Drug licence no. (Form 20, 21) / ड्रग लाइसेंस नं. (फॉर्म 20, 21) <span className="text-teal-700">*</span>
              </label>
              <input
                id="license-numbers" maxLength={80}
                type="text"
                required
                value={profile.drugLicenseNumbers}
                onChange={(e) => updateField('drugLicenseNumbers', e.target.value)}
                placeholder="e.g. UP-20B-1234, UP-21B-1235 / जैसे UP-20B-1234"
                className={`${inputClass} font-mono` + errCls(profile.drugLicenseNumbers)}
              />
              <ErrMsg v={profile.drugLicenseNumbers} />
              <Count v={profile.drugLicenseNumbers} max={80} />
              <p className="text-[11px] text-slate-400 mt-1.5">
                Separate licences with a comma. / कई लाइसेंस हों तो कॉमा लगाएं।
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="store-address" className="block text-sm font-medium text-slate-600 mb-1.5">
              05. Shop address / दुकान का पता <span className="text-teal-700">*</span>
            </label>
            <textarea
              id="store-address" maxLength={150}
              rows={2}
              required
              value={profile.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Shop no., street, area, city, PIN / दुकान नं., गली, इलाका, शहर, पिन"
              className={inputClass + errCls(profile.address)}
            />
              <ErrMsg v={profile.address} />
              <Count v={profile.address} max={150} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {([
              ['req-holder', 'licenseHolderName', 'Licence Holder Name / लाइसेंस धारक'],
              ['req-pharmacist', 'pharmacistName', 'Pharmacist name / फार्मासिस्ट का नाम'],
              ['req-reg', 'pharmacistRegNo', 'Pharmacist reg. no. / फार्मासिस्ट रजि. नंबर'],
            ] as const).map(([id, key, label]) => (
              <div key={id}>
                <label htmlFor={id} className="block text-sm font-medium text-slate-600 mb-1.5">
                  {label} <span className="text-teal-700">*</span>
                </label>
                <input id={id} type="text" maxLength={key === 'pharmacistRegNo' ? 30 : 50} value={(profile as any)[key] || ''}
                  onChange={(e) => updateField(key as any, e.target.value as any)}
                  className={inputClass + errCls((profile as any)[key])} />
                <ErrMsg v={(profile as any)[key]} />
                <Count v={(profile as any)[key]} max={key === 'pharmacistRegNo' ? 30 : 50} />
              </div>
            ))}
          </div>

          {/* Photo Upload kept visible above the fold (optional, not mandatory) */}
          <div id="req-photo" className="flex flex-col sm:flex-row sm:items-center gap-5 pt-3 border-t border-slate-100">
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center">
              {profile.pharmacistPhotoUrl && !photoError ? (
                <img
                  src={profile.pharmacistPhotoUrl}
                  alt={profile.pharmacistName || 'Registered Pharmacist'}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserCheck className="w-8 h-8 text-slate-400" />
              )}
            </div>

            <div className="flex-1">
              <p className="text-sm font-medium text-slate-600">
                Pharmacist Photo / फार्मासिस्ट की फोटो <span className="text-teal-700">*</span>
              </p>
              <p className="text-xs text-slate-400 mt-0.5 mb-3">
                Upload a clear face photo from your phone. / फोन से साफ फोटो अपलोड करें।
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {photoBusy ? 'Preparing photo… / फोटो तैयार हो रही है…' : 'Upload photo / फोटो लगाएं'}
                </button>
                <ErrMsg v={profile.pharmacistPhotoUrl} />
                {photoMsg && <p className="text-xs font-semibold text-red-600">{photoMsg}</p>}
                {profile.pharmacistPhotoUrl !== DEFAULT_PHARMACIST_PHOTO && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoError(false);
                      updateField('pharmacistPhotoUrl', DEFAULT_PHARMACIST_PHOTO);
                    }}
                    className="hidden"
                  >
                    Use sample photo / सैंपल फोटो
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Hidden-by-default Optional & Extra Details */}
        <div className="bg-slate-50/40">
          <button
            type="button"
            onClick={() => setShowOptional((prev) => !prev)}
            className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div>
              <p className="text-sm font-medium text-slate-700">
                + More details: phone, timings (optional) / + और जानकारी: फोन, समय (वैकल्पिक)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg shrink-0">
              {showOptional ? (
                <>
                  <span>Hide / छिपाएं</span> <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Add / जोड़ें</span> <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </span>
          </button>

          {(
            <div className="px-6 pb-6 pt-2 space-y-5 border-t border-slate-200 bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="hidden">
                  <label htmlFor="holder-name" className="block text-sm font-medium text-slate-600 mb-1.5">
                    Licence holder name / लाइसेंस धारक का नाम
                  </label>
                  <input
                    id="holder-name"
                    type="text"
                    value={profile.licenseHolderName}
                    onChange={(e) => updateField('licenseHolderName', e.target.value)}
                    placeholder="Licence holder name / लाइसेंस धारक"
                    className={inputClass}
                  />
                </div>

                <div className={showOptional ? '' : 'hidden'}>
                  <label htmlFor="store-phone" className="block text-sm font-medium text-slate-600 mb-1.5">
                    Phone or WhatsApp / फोन या WhatsApp
                  </label>
                  <input
                    id="store-phone" maxLength={15}
                    type="tel"
                    value={profile.storePhone || ''}
                    onChange={(e) => updateField('storePhone', e.target.value)}
                    placeholder="Phone or WhatsApp / फोन या WhatsApp"
                    className={inputClass}
                  />
                </div>

                <div className="hidden">
                  <label htmlFor="pharmacist-name" className="block text-sm font-medium text-slate-600 mb-1.5">
                    Pharmacist name / फार्मासिस्ट का नाम
                  </label>
                  <input
                    id="pharmacist-name"
                    type="text"
                    value={profile.pharmacistName}
                    onChange={(e) => updateField('pharmacistName', e.target.value)}
                    placeholder="Pharmacist name / फार्मासिस्ट का नाम"
                    className={inputClass}
                  />
                </div>

                <div className="hidden">
                  <label htmlFor="pharmacist-reg" className="block text-sm font-medium text-slate-600 mb-1.5">
                    Pharmacist reg. number / फार्मासिस्ट रजि. नंबर
                  </label>
                  <input
                    id="pharmacist-reg"
                    type="text"
                    value={profile.pharmacistRegNo}
                    onChange={(e) => updateField('pharmacistRegNo', e.target.value)}
                    placeholder="Registration number / रजिस्ट्रेशन नंबर"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div className={showOptional ? '' : 'hidden'}>
                  <label htmlFor="store-hours" className="block text-sm font-medium text-slate-600 mb-1.5">
                    Shop timings / दुकान का समय
                  </label>
                  <input
                    id="store-hours" maxLength={40}
                    type="text"
                    value={profile.storeHours || ''}
                    onChange={(e) => updateField('storeHours', e.target.value)}
                    placeholder="e.g. 9 AM – 10 PM / जैसे सुबह 9 – रात 10"
                    className={inputClass}
                  />
                </div>

                <div className="hidden">
                  <label htmlFor="custom-domain" className="block text-sm font-medium text-slate-600 mb-1.5">
                    Custom Domain <span className="text-xs font-normal text-slate-400">(Only if purchased)</span>
                  </label>
                  <input
                    id="custom-domain"
                    type="text"
                    value={profile.customDomain}
                    onChange={(e) => updateField('customDomain', e.target.value)}
                    placeholder="Your own domain, if any / अपना डोमेन, अगर है"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="hidden p-6 bg-slate-50/70 rounded-b-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-slate-500">
            Ready with 3 required fields · Optional details can be updated anytime.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Updated / अपडेट
              </span>
            )}
            <button
              type="button"
              onClick={onGoToStock}
              className="px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Next: medicine stock / आगे: दवा स्टॉक
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Preview page / पेज देखें
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </form>
      <aside className="hidden lg:block lg:sticky lg:top-24 self-start bg-teal-50 border border-teal-200 rounded-xl p-5 text-sm text-teal-950 space-y-1">
        <p className="font-semibold text-base">🚀 Go live in 5 minutes / 5 मिनट में लाइव</p>
        <p className="pt-2">Fill all fields marked * / * वाली सभी जानकारी भरें</p>
        <p className="pt-2">Saves automatically ✓ / अपने आप सेव होता है ✓</p>
        <p className="pt-2">Photo: a clear face photo / फोटो: साफ चेहरे वाली</p>
      </aside>
      </div>
    </div>
  );
};
