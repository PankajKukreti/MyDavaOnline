export type StoreType = 'retail' | 'hospital';

export type StatePresetId = 'upfsda' | 'mh_fda' | 'dl_drugs' | 'rj_dc' | 'india_cdsco';

export type PortalLanguage = 'en' | 'hi';

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface StatePreset {
  id: StatePresetId;
  stateName: string;
  authorityShort: string;
  authorityFull: string;
  circularNote: string;
  hindiAuthorityFull: string;
  hindiCircularNote: string;
}

export interface StoreProfile {
  statePreset: StatePresetId;
  storeType: StoreType;
  storeName: string;
  licenseHolderName: string;
  drugLicenseNumbers: string;
  address: string;
  pharmacistName: string;
  pharmacistRegNo: string;
  pharmacistPhotoUrl: string;
  customDomain: string;
  shortSlug?: string;
  storePhone?: string;
  storeHours?: string;
  lastUpdatedIso: string;
}

export interface MedicineItem {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  packSize: string;
  quantity: number;
  status: StockStatus;
  ptrPrice: number;
  ptcPrice: number;
}

export const STATE_PRESETS: Record<StatePresetId, StatePreset> = {
  upfsda: {
    id: 'upfsda',
    stateName: 'Uttar Pradesh',
    authorityShort: 'UPFSDA',
    authorityFull: 'Food Safety & Drug Administration, Uttar Pradesh',
    circularNote: 'Compliance Disclosure per Circular FSDA/OC/2026-27/3208 (Weekly Stock & Transparency)',
    hindiAuthorityFull: 'खाद्य सुरक्षा एवं औषधि प्रशासन, उत्तर प्रदेश (UPFSDA)',
    hindiCircularNote: 'परिपत्र FSDA/OC/2026-27/3208 के अनुसार सार्वजनिक लाइसेंस एवं साप्ताहिक स्टॉक विवरण',
  },
  mh_fda: {
    id: 'mh_fda',
    stateName: 'Maharashtra',
    authorityShort: 'MH-FDA',
    authorityFull: 'Food and Drug Administration, Maharashtra',
    circularNote: 'Public Pharmacy Transparency & Weekly Inventory Disclosure',
    hindiAuthorityFull: 'खाद्य एवं औषधि प्रशासन, महाराष्ट्र',
    hindiCircularNote: 'सार्वजनिक फार्मेसी पारदर्शिता एवं साप्ताहिक स्टॉक विवरण',
  },
  dl_drugs: {
    id: 'dl_drugs',
    stateName: 'Delhi NCT',
    authorityShort: 'Delhi Drugs Control',
    authorityFull: 'Drugs Control Department, Govt. of NCT of Delhi',
    circularNote: 'Licensed Pharmacy Public Verification & Stock Availability Portal',
    hindiAuthorityFull: 'औषधि नियंत्रण विभाग, दिल्ली सरकार',
    hindiCircularNote: 'पंजीकृत फार्मेसी सत्यापन एवं साप्ताहिक स्टॉक विवरण',
  },
  rj_dc: {
    id: 'rj_dc',
    stateName: 'Rajasthan',
    authorityShort: 'Rajasthan DC',
    authorityFull: 'Drug Control Organization, Rajasthan',
    circularNote: 'Licensed Chemist Public Record & Weekly Stock Disclosure',
    hindiAuthorityFull: 'औषधि नियंत्रण संगठन, राजस्थान',
    hindiCircularNote: 'पंजीकृत केमिस्ट लाइसेंस एवं साप्ताहिक स्टॉक विवरण',
  },
  india_cdsco: {
    id: 'india_cdsco',
    stateName: 'All-India Standard',
    authorityShort: 'Drugs & Cosmetics Act',
    authorityFull: 'Pan-India Pharmacy Compliance Standard (D&C Act, 1940)',
    circularNote: 'Standard Public License, Pharmacist Verification & Inventory Portal',
    hindiAuthorityFull: 'अखिल भारतीय फार्मेसी पारदर्शिता मानक (औषधि एवं प्रसाधन सामग्री अधिनियम)',
    hindiCircularNote: 'सार्वजनिक लाइसेंस, फार्मासिस्ट सत्यापन एवं साप्ताहिक स्टॉक विवरण',
  },
};

export const DEFAULT_PHARMACIST_PHOTO = '';

export const EMPTY_STORE_PROFILE: StoreProfile = {
  statePreset: 'upfsda',
  storeType: 'retail',
  storeName: '',
  licenseHolderName: '',
  drugLicenseNumbers: '',
  address: '',
  pharmacistName: '',
  pharmacistRegNo: '',
  pharmacistPhotoUrl: '',
  customDomain: '',
  storePhone: '',
  storeHours: '',
  lastUpdatedIso: new Date().toISOString(),
};

export const DEFAULT_STORE_PROFILE: StoreProfile = {
  statePreset: 'upfsda',
  storeType: 'retail',
  storeName: 'MedCare Pharmacy (SAMPLE)',
  licenseHolderName: 'Ramesh Chandra Verma',
  drugLicenseNumbers: 'UP-LKO-20/2024-4812 · UP-LKO-21/2024-4813',
  address: 'Shop No. 14, Ground Floor, Shahnajaf Road, Hazratganj, Lucknow, UP 226001',
  pharmacistName: 'Rajesh Kumar Sharma',
  pharmacistRegNo: 'UPPC-48219',
  pharmacistPhotoUrl: DEFAULT_PHARMACIST_PHOTO,
  customDomain: '',
  storePhone: '+91 98390 48219',
  storeHours: '9:00 AM – 10:00 PM (All Days)',
  lastUpdatedIso: new Date().toISOString(),
};

export const DEFAULT_MEDICINES: MedicineItem[] = [
  {
    id: 'med-1',
    brandName: 'Dolo 650 Tablet',
    genericName: 'Paracetamol 650 mg',
    manufacturer: 'Micro Labs Ltd',
    packSize: 'Strip of 15',
    quantity: 142,
    status: 'In Stock',
    ptrPrice: 24.5,
    ptcPrice: 33.76,
  },
  {
    id: 'med-2',
    brandName: 'Augmentin 625 Duo',
    genericName: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
    manufacturer: 'GlaxoSmithKline',
    packSize: 'Strip of 10',
    quantity: 56,
    status: 'In Stock',
    ptrPrice: 148.0,
    ptcPrice: 201.71,
  },
  {
    id: 'med-3',
    brandName: 'Pan-D Capsule PR',
    genericName: 'Pantoprazole 40mg + Domperidone 30mg',
    manufacturer: 'Alkem Laboratories',
    packSize: 'Strip of 15',
    quantity: 88,
    status: 'In Stock',
    ptrPrice: 138.2,
    ptcPrice: 199.0,
  },
  {
    id: 'med-6',
    brandName: 'Azithral 500 Tablet',
    genericName: 'Azithromycin 500 mg',
    manufacturer: 'Alembic Pharmaceuticals',
    packSize: 'Strip of 5',
    quantity: 9,
    status: 'Low Stock',
    ptrPrice: 91.0,
    ptcPrice: 119.8,
  },
  {
    id: 'med-9',
    brandName: 'Shelcal 500 Tablet',
    genericName: 'Calcium 500mg + Vitamin D3 250 IU',
    manufacturer: 'Torrent Pharmaceuticals',
    packSize: 'Strip of 15',
    quantity: 0,
    status: 'Out of Stock',
    ptrPrice: 96.0,
    ptcPrice: 131.3,
  },
];

export const PORTAL_COPY = {
  en: {
    verifiedPortal: 'Public Pharmacy Disclosure',
    lastUpdated: 'Weekly Stock Last Updated',
    retailBadge: 'Retail Medical Store',
    hospitalBadge: 'Hospital-Attached Pharmacy (PTR & PTC Enabled)',
    licenseSection: 'Licensed Store & Premises Details',
    licenseNumbers: 'Drug Licence Number(s)',
    licenseHolder: 'Licence Holder',
    premisesAddress: 'Licensed Premises Address',
    pharmacistSection: 'Appointed Registered Pharmacist',
    pharmacistName: 'Pharmacist Name',
    pharmacistReg: 'Registration Number',
    inventorySection: 'Weekly Medicine Stock Availability',
    searchPlaceholder: 'Search by medicine brand, generic salt, or manufacturer...',
    allFilter: 'All',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    outOfStock: 'Out of Stock',
    colMedicine: 'Medicine / Brand',
    colGeneric: 'Generic / Salt',
    colCompany: 'Manufacturer',
    colPack: 'Pack',
    colStatus: 'Availability',
    colPtr: 'PTR (Procurement)',
    colPtc: 'PTC (Selling Price)',
    itemsShown: 'medicines listed',
    noResults: 'No medicines match your search.',
    footerNotice: 'Made with MyDavaOnline — an independent free tool, not a government service. The store owner is responsible for all details shown.',
    standeeTitle: 'SCAN TO SEE LICENCE, PHARMACIST & WEEKLY STOCK',
    standeeSubtitle: 'View Drug Licence, Registered Pharmacist Photo & Available Medicines',
    storePhoneLabel: 'Store Phone / WhatsApp',
    storeHoursLabel: 'Opening Hours',
  },
  hi: {
    verifiedPortal: 'सार्वजनिक फार्मेसी विवरण',
    lastUpdated: 'साप्ताहिक स्टॉक अंतिम अपडेट',
    retailBadge: 'रिटेल मेडिकल स्टोर',
    hospitalBadge: 'अस्पताल फार्मेसी (PTR एवं PTC मूल्य सहित)',
    licenseSection: 'लाइसेंस एवं मेडिकल स्टोर विवरण',
    licenseNumbers: 'ड्रग लाइसेंस नंबर',
    licenseHolder: 'लाइसेंस धारक का नाम',
    premisesAddress: 'मेडिकल स्टोर का पूरा पता',
    pharmacistSection: 'नियुक्त पंजीकृत फार्मासिस्ट',
    pharmacistName: 'फार्मासिस्ट का नाम',
    pharmacistReg: 'पंजीकरण संख्या',
    inventorySection: 'साप्ताहिक दवा स्टॉक उपलब्धता',
    searchPlaceholder: 'दवा का नाम, सॉल्ट (जेनेरिक) या कंपनी खोजें...',
    allFilter: 'सभी',
    inStock: 'उपलब्ध',
    lowStock: 'सीमित स्टॉक',
    outOfStock: 'स्टॉक समाप्त',
    colMedicine: 'दवा / ब्रांड नाम',
    colGeneric: 'जेनेरिक / सॉल्ट',
    colCompany: 'निर्माता कंपनी',
    colPack: 'पैक',
    colStatus: 'उपलब्धता',
    colPtr: 'खरीद मूल्य (PTR)',
    colPtc: 'बिक्री मूल्य (PTC)',
    itemsShown: 'दवाइयां सूचीबद्ध',
    noResults: 'आपकी खोज से कोई दवा नहीं मिली।',
    footerNotice: 'MyDavaOnline से बना — स्वतंत्र मुफ्त टूल, सरकारी सेवा नहीं। सभी जानकारी की ज़िम्मेदारी स्टोर मालिक की है।',
    standeeTitle: 'लाइसेंस, फार्मासिस्ट व साप्ताहिक दवा स्टॉक देखने के लिए स्कैन करें',
    standeeSubtitle: 'ड्रग लाइसेंस नंबर, पंजीकृत फार्मासिस्ट फोटो और उपलब्ध दवाइयों की सूची देखें',
    storePhoneLabel: 'संपर्क / व्हाट्सएप नंबर',
    storeHoursLabel: 'खुलने का समय',
  },
} as const;

export function getMedicineFormBadge(brandName: string, packSize: string): {
  code: string;
  classes: string;
} {
  const text = `${brandName} ${packSize}`.toLowerCase();
  if (/(syrup|syp|suspension|drops|liquid|solution|ml bottle)/.test(text)) {
    return { code: 'SYP', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (/(capsule|\bcap\b|\bdsr\b|\bpr\b)/.test(text)) {
    return { code: 'CAP', classes: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
  }
  if (/(pen|vial|inj|injection)/.test(text)) {
    return { code: 'INJ', classes: 'bg-sky-50 text-sky-800 border-sky-200' };
  }
  if (/(gel|cream|ointment|lotion|spray|inhaler|rotacaps)/.test(text)) {
    return { code: 'TOP', classes: 'bg-teal-50 text-teal-800 border-teal-200' };
  }
  if (/(powder|sachet|ors|granules)/.test(text)) {
    return { code: 'PWD', classes: 'bg-purple-50 text-purple-800 border-purple-200' };
  }
  return { code: 'TAB', classes: 'bg-blue-50 text-blue-700 border-blue-200' };
}

export function getStatusRowClass(status: StockStatus): string {
  if (status === 'In Stock') return 'bg-emerald-50/25 hover:bg-emerald-50/50';
  if (status === 'Low Stock') return 'bg-amber-50/45 hover:bg-amber-50/70';
  return 'bg-rose-50/45 hover:bg-rose-50/70';
}

/** Full word for each medicine form code (shown instead of "TAB", "SYP"…). */
export const FORM_NAME: Record<string, { en: string; hi: string }> = {
  TAB: { en: 'Tablet', hi: 'टैबलेट' },
  CAP: { en: 'Capsule', hi: 'कैप्सूल' },
  SYP: { en: 'Syrup', hi: 'सिरप' },
  INJ: { en: 'Injection', hi: 'इंजेक्शन' },
  TOP: { en: 'Cream/Spray', hi: 'क्रीम/स्प्रे' },
  PWD: { en: 'Powder', hi: 'पाउडर' },
};
