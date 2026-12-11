import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Upload,
  Download,
  CheckCircle2,
  FileSpreadsheet,
  AlertTriangle,
  ScanBarcode,
  X,
  Database,
  Globe,
  RefreshCw,
  Copy,
  Check,
  Info,
} from 'lucide-react';
import {
  DEFAULT_MEDICINES,
  getMedicineFormBadge,
  getStatusRowClass,
  MedicineItem,
  StockStatus,
  StoreType,
} from '../types/pharmacy';
import { CatalogMedicine, ESSENTIAL_100_MEDICINES } from '../data/essentialMedicines';
import { contributeShared, searchShared } from '../data/sharedCatalog';
import { MAX_MEDICINES } from '../data/storeApi';
import { downloadStockCsv } from './stockCsv';
import { tr, useUiLang } from './uiLanguage';
import { HelpBox, HELP_STEP2 } from './HelpBox';

interface StockSheetEditorProps {
  storeType: StoreType;
  storeName: string;
  lastUpdatedIso: string;
  medicines: MedicineItem[];
  onChangeMedicines: (items: MedicineItem[]) => void;
  onMarkVerifiedToday: () => void;
}

export const isSampleId = (id: string) => /^med-\d{1,2}$/.test(String(id));

const PACK_CHIPS = ['Strip of 10', 'Strip of 15', '100 ml', '1 vial'];
const CUSTOM_CATALOG_KEY = 'davasetu_custom_catalog_v1';
const DIRECTORY_CONFIG_KEY = 'mydavaonline_directory_config_v1';

const CENTRAL_DIRECTORY_SCRIPT = `// Paste into your 1 Master Public Google Sheet (Extensions > Apps Script)
// Columns in Sheet1: Brand Name | Generic Salt | Manufacturer | Pack Size | Barcode
function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const rows = sheet.getDataRange().getValues();
  return ContentService.createTextOutput(JSON.stringify(rows))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    const brand = String(data.brandName || '').trim();
    if (!brand) return ContentService.createTextOutput('SKIPPED');
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    const existing = sheet.getDataRange().getValues().map(r => String(r[0]).toLowerCase());
    if (existing.includes(brand.toLowerCase())) {
      return ContentService.createTextOutput('EXISTS');
    }
    // Zero personal/store info stored — only medicine catalog fields
    sheet.appendRow([
      brand,
      String(data.genericName || '').trim(),
      String(data.manufacturer || '').trim(),
      String(data.packSize || 'Strip of 10').trim(),
      String(data.barcode || '').trim()
    ]);
    return ContentService.createTextOutput('ADDED');
  } finally {
    lock.releaseLock();
  }
}`;

function toGoogleSheetCsvUrl(inputUrl: string): string {
  const trimmed = inputUrl.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv`;
  }
  return trimmed;
}

const SAMPLE_CSV_DATA = `Brand Name,Generic Salt,Manufacturer,Pack Size,Quantity,PTR,PTC,Barcode
Crocin Advance 500,Paracetamol 500mg,GlaxoSmithKline,Strip of 15,85,16.50,23.20,8901234001028
Allegra 120mg Tablet,Fexofenadine 120mg,Sanofi India,Strip of 10,42,165.00,228.40,8901234001219
Omez 20 Capsule,Omeprazole 20mg,Dr. Reddy's Labs,Strip of 20,110,42.00,62.50,8901234001141
Atorva 10 Tablet,Atorvastatin 10mg,Zydus Lifesciences,Strip of 15,8,64.00,91.00,8901234001363
Becosules Capsule,Vitamin B-Complex + Vitamin C,Pfizer Ltd,Strip of 20,0,38.00,52.90,8901234001479`;

function parseCsvLines(rawText: string): MedicineItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const hasHeader =
    firstLower.includes('brand') ||
    firstLower.includes('medicine') ||
    firstLower.includes('name') ||
    firstLower.includes('qty');

  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines
    .map((line, index): MedicineItem | null => {
      const separator = line.includes('\t') ? '\t' : ',';
      const cols = line.split(separator).map((c) => c.trim().replace(/^"|"$/g, ''));
      const brandName = cols[0];
      if (!brandName) return null;

      const genericName = cols[1] || 'Standard Formulation';
      const manufacturer = cols[2] || 'Registered Manufacturer';
      const packSize = cols[3] || 'Strip of 10';
      const qtyRaw = Number.parseInt(cols[4] || '10', 10);
      const quantity = Number.isNaN(qtyRaw) ? 10 : Math.max(0, qtyRaw);
      const ptrRaw = Number.parseFloat(cols[5] || '0');
      const ptcRaw = Number.parseFloat(cols[6] || '0');

      const status: StockStatus =
        quantity === 0 ? 'Out of Stock' : quantity <= 10 ? 'Low Stock' : 'In Stock';

      return {
        id: `csv-${Date.now()}-${index}`,
        brandName,
        genericName,
        manufacturer,
        packSize,
        quantity,
        status,
        ptrPrice: Number.isNaN(ptrRaw) ? 0 : ptrRaw,
        ptcPrice: Number.isNaN(ptcRaw) ? 0 : ptcRaw,
      };
    })
    .filter((item): item is MedicineItem => item !== null);
}

function parseCatalogCsv(rawText: string): CatalogMedicine[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const hasHeader =
    firstLower.includes('brand') ||
    firstLower.includes('medicine') ||
    firstLower.includes('name');
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines
    .map((line, idx): CatalogMedicine | null => {
      const separator = line.includes('\t') ? '\t' : ',';
      const cols = line.split(separator).map((c) => c.trim().replace(/^"|"$/g, ''));
      const brandName = cols[0];
      if (!brandName) return null;
      return {
        brandName,
        genericName: cols[1] || 'Standard Formulation',
        manufacturer: cols[2] || 'Registered Manufacturer',
        packSize: cols[3] || 'Strip of 10',
        ptrPrice: Number.parseFloat(cols[5] || cols[4] || '0') || 0,
        ptcPrice: Number.parseFloat(cols[6] || '0') || 0,
        barcode: cols[7] || `CUSTOM-${idx + 1}`,
      };
    })
    .filter((item): item is CatalogMedicine => item !== null);
}

export const StockSheetEditor: React.FC<StockSheetEditorProps> = ({
  storeType,
  storeName,
  lastUpdatedIso,
  medicines,
  onChangeMedicines,
  onMarkVerifiedToday,
}) => {
  const isHospital = storeType === 'hospital';
  const lang = useUiLang();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const catalogInputRef = useRef<HTMLInputElement>(null);
  const newBrandInputRef = useRef<HTMLInputElement>(null);
  const newQtyInputRef = useRef<HTMLInputElement>(null);
  const scanOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const brandOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tableQtyRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [query, setQuery] = useState('');
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Custom / Central Directory catalog
  const [customCatalog, setCustomCatalog] = useState<CatalogMedicine[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_CATALOG_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [showDirectoryModal, setShowDirectoryModal] = useState(false);
  const [directorySheetUrl, setDirectorySheetUrl] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(DIRECTORY_CONFIG_KEY);
      if (raw) return JSON.parse(raw).sheetUrl || '';
    } catch {
      // Ignore
    }
    return '';
  });
  const [directoryWriteUrl, setDirectoryWriteUrl] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(DIRECTORY_CONFIG_KEY);
      if (raw) return JSON.parse(raw).writeUrl || '';
    } catch {
      // Ignore
    }
    return '';
  });
  const [autoContribute, setAutoContribute] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(DIRECTORY_CONFIG_KEY);
      if (raw) return JSON.parse(raw).autoContribute ?? true;
    } catch {
      // Ignore
    }
    return true;
  });
  const [syncingDirectory, setSyncingDirectory] = useState(false);
  const [directoryStatus, setDirectoryStatus] = useState<string | null>(null);
  const [copiedDirScript, setCopiedDirScript] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_CATALOG_KEY, JSON.stringify(customCatalog));
    } catch {
      // Ignore quota errors
    }
  }, [customCatalog]);

  useEffect(() => {
    try {
      localStorage.setItem(
        DIRECTORY_CONFIG_KEY,
        JSON.stringify({
          sheetUrl: directorySheetUrl,
          writeUrl: directoryWriteUrl,
          autoContribute,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [directorySheetUrl, directoryWriteUrl, autoContribute]);

  const masterCatalog = useMemo(() => {
    const seen = new Set<string>();
    const combined: CatalogMedicine[] = [];
    for (const item of [...customCatalog, ...ESSENTIAL_100_MEDICINES]) {
      const key = item.brandName.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    return combined;
  }, [customCatalog]);

  // Barcode / Quick-Scan State
  const [scanInput, setScanInput] = useState('');
  const [scanActiveIdx, setScanActiveIdx] = useState(0);
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);

  // Quick Add row state + autocomplete
  const [newBrand, setNewBrand] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [brandActiveIdx, setBrandActiveIdx] = useState(0);
  const [newGeneric, setNewGeneric] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');
  const [newPack, setNewPack] = useState('Strip of 10');
  const [newQty, setNewQty] = useState('25');
  const [newPtr, setNewPtr] = useState('45.00');
  const [newPtc, setNewPtc] = useState('62.00');

  const [sharedHits, setSharedHits] = useState<CatalogMedicine[]>([]);
  useEffect(() => {
    const t = setTimeout(() => { searchShared(newBrand).then(setSharedHits).catch(() => setSharedHits([])); }, 400);
    return () => clearTimeout(t);
  }, [newBrand]);
  const kbdNav = useRef(false);

  const brandSuggestions = useMemo(() => {
    const q = newBrand.trim().toLowerCase();
    if (q.length < 1) return masterCatalog.slice(0, 8);
    const local = masterCatalog.filter(
      (m) =>
        m.brandName.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.barcode.toLowerCase().includes(q)
    );
    const seen = new Set(local.map((m) => m.brandName.toLowerCase()));
    return [...local, ...sharedHits.filter((m) => !seen.has(m.brandName.toLowerCase()))].slice(0, 8);
  }, [newBrand, masterCatalog, sharedHits]);

  const scanSuggestions = useMemo(() => {
    const q = scanInput.trim().toLowerCase();
    if (q.length < 2) return [];
    return masterCatalog
      .filter(
        (m) =>
          m.barcode.toLowerCase().includes(q) ||
          m.brandName.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [scanInput, masterCatalog]);

  const filteredMedicines = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter(
      (m) =>
        m.brandName.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q)
    );
  }, [medicines, query]);

  const daysSinceUpdate = useMemo(() => {
    const diffMs = Date.now() - new Date(lastUpdatedIso).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  }, [lastUpdatedIso]);

  const addCatalogItemToStock = (cat: CatalogMedicine, qty = 25) => {
    const existing = medicines.find(
      (m) => m.brandName.toLowerCase() === cat.brandName.toLowerCase()
    );
    if (existing) {
      const updatedQty = existing.quantity + qty;
      onChangeMedicines(
        medicines.map((m) =>
          m.id === existing.id
            ? {
                ...m,
                quantity: updatedQty,
                status: updatedQty === 0 ? 'Out of Stock' : updatedQty <= 10 ? 'Low Stock' : 'In Stock',
              }
            : m
        )
      );
      setScanFeedback(`Updated ${cat.brandName} (+${qty} added, total ${updatedQty}).`);
      setImportFeedback(`${cat.brandName}: already in your list, quantity updated to ${updatedQty} / पहले से लिस्ट में है, मात्रा अपडेट की गई`);
    } else {
      const newItem: MedicineItem = {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        brandName: cat.brandName,
        genericName: cat.genericName,
        manufacturer: cat.manufacturer,
        packSize: cat.packSize,
        quantity: qty,
        status: qty === 0 ? 'Out of Stock' : qty <= 10 ? 'Low Stock' : 'In Stock',
        ptrPrice: cat.ptrPrice,
        ptcPrice: cat.ptcPrice,
      };
      onChangeMedicines([newItem, ...medicines]);
      setScanFeedback(`Added ${cat.brandName} (${cat.manufacturer}) to Weekly Stock.`);
    }
    setScanInput('');
    setTimeout(() => setScanFeedback(null), 3000);
  };

  useEffect(() => {
    setScanActiveIdx(0);
  }, [scanInput]);

  useEffect(() => {
    setBrandActiveIdx(0);
  }, [newBrand]);

  useEffect(() => {
    scanOptionRefs.current[scanActiveIdx]?.scrollIntoView({ block: 'nearest' });
  }, [scanActiveIdx]);

  useEffect(() => {
    if (showSuggestions && kbdNav.current) {
      kbdNav.current = false;
      brandOptionRefs.current[brandActiveIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [brandActiveIdx, showSuggestions]);

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = scanInput.trim().toLowerCase();
    if (!q) return;

    const exactBarcode = masterCatalog.find((m) => m.barcode.toLowerCase() === q);
    if (exactBarcode && scanSuggestions.length <= 1) {
      addCatalogItemToStock(exactBarcode, 25);
      return;
    }

    if (scanSuggestions.length > 0) {
      const target = scanSuggestions[scanActiveIdx] || scanSuggestions[0];
      addCatalogItemToStock(target, 25);
      return;
    }

    setScanFeedback(`No match found for "${scanInput}". Add manually below or upload your Excel CSV.`);
  };

  const handleScanKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && scanSuggestions.length > 0) {
      e.preventDefault();
      setScanActiveIdx((prev) => (prev + 1) % scanSuggestions.length);
    } else if (e.key === 'ArrowUp' && scanSuggestions.length > 0) {
      e.preventDefault();
      setScanActiveIdx((prev) => (prev - 1 + scanSuggestions.length) % scanSuggestions.length);
    } else if (e.key === 'Escape') {
      setScanInput('');
    }
  };

  const handleSelectSuggestion = (cat: CatalogMedicine) => {
    setNewBrand(cat.brandName);
    setNewGeneric(cat.genericName);
    setNewManufacturer(cat.manufacturer);
    setNewPack(cat.packSize);
    setNewPtr(cat.ptrPrice.toFixed(2));
    setNewPtc(cat.ptcPrice.toFixed(2));
    setShowSuggestions(false);
    // Phones: close the keyboard (no letter→number keyboard jump). Computers: go to Qty.
    if (window.matchMedia('(pointer: coarse)').matches) {
      (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    setTimeout(() => {
      newQtyInputRef.current?.focus();
      newQtyInputRef.current?.select();
    }, 0);
  };

  const handleBrandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') kbdNav.current = true;
    if (e.key === 'ArrowDown' && brandSuggestions.length > 0) {
      e.preventDefault();
      setShowSuggestions(true);
      setBrandActiveIdx((prev) => (prev + 1) % brandSuggestions.length);
    } else if (e.key === 'ArrowUp' && brandSuggestions.length > 0) {
      e.preventDefault();
      setShowSuggestions(true);
      setBrandActiveIdx((prev) => (prev - 1 + brandSuggestions.length) % brandSuggestions.length);
    } else if (e.key === 'Enter' && showSuggestions && brandSuggestions.length > 0) {
      e.preventDefault();
      const target = brandSuggestions[brandActiveIdx] || brandSuggestions[0];
      handleSelectSuggestion(target);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const handleAddMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrand.trim()) return;
    if (medicines.length >= MAX_MEDICINES) {
      setImportFeedback('Limit reached: 500 medicines max / सीमा: अधिकतम 500 दवाइयां');
      return;
    }

    const cleanBrand = newBrand.trim();
    const cleanGeneric = newGeneric.trim() || 'As per pack label';
    const cleanManufacturer = newManufacturer.trim() || 'Standard Pharma';
    const cleanPack = newPack.trim() || 'Strip of 10';
    const quantity = Math.max(0, Number.parseInt(newQty || '0', 10) || 0);
    const status: StockStatus =
      quantity === 0 ? 'Out of Stock' : quantity <= 10 ? 'Low Stock' : 'In Stock';

    const dup = medicines.find((m) => m.brandName.trim().toLowerCase() === cleanBrand.toLowerCase());
    if (dup) {
      const q = dup.quantity + quantity;
      onChangeMedicines(medicines.map((m) => (m.id === dup.id
        ? { ...m, quantity: q, status: q === 0 ? 'Out of Stock' : q <= 10 ? 'Low Stock' : 'In Stock' } : m)));
      setImportFeedback(`${dup.brandName}: already in list, quantity now ${q} / ${dup.brandName}: पहले से लिस्ट में, मात्रा अब ${q}`);
      setNewBrand('');
      return;
    }

    const newItem: MedicineItem = {
      id: `med-${Date.now()}`,
      brandName: cleanBrand,
      genericName: cleanGeneric,
      manufacturer: cleanManufacturer,
      packSize: cleanPack,
      quantity,
      status,
      ptrPrice: Number.parseFloat(newPtr) || 0,
      ptcPrice: Number.parseFloat(newPtc) || 0,
    };

    onChangeMedicines([newItem, ...medicines]);

    // Auto-add new unknown medicines to the Shared Directory (no personal/store data)
    const existsInCatalog = masterCatalog.some(
      (m) => m.brandName.toLowerCase() === cleanBrand.toLowerCase()
    );
    if (!existsInCatalog) {
      const newCatalogEntry: CatalogMedicine = {
        brandName: cleanBrand,
        genericName: cleanGeneric,
        manufacturer: cleanManufacturer,
        packSize: cleanPack,
        ptrPrice: Number.parseFloat(newPtr) || 0,
        ptcPrice: Number.parseFloat(newPtc) || 0,
        barcode: `DIR-${Date.now().toString().slice(-6)}`,
      };
      setCustomCatalog((prev) => [newCatalogEntry, ...prev]);
      contributeShared(newCatalogEntry);

      if (autoContribute && directoryWriteUrl.trim()) {
        fetch(directoryWriteUrl.trim(), {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            brandName: cleanBrand,
            genericName: cleanGeneric,
            manufacturer: cleanManufacturer,
            packSize: cleanPack,
            barcode: newCatalogEntry.barcode,
          }),
        }).catch(() => {
          // Non-blocking background contribution
        });
        setImportFeedback(
          `Added "${cleanBrand}" to your stock & submitted to the Central Medicine Directory.`
        );
      } else {
        setImportFeedback(`Added ${cleanBrand} ✓ / ${cleanBrand} जोड़ी गई ✓`);
      }
    }

    setNewBrand('');
    setNewGeneric('');
    setNewManufacturer('');
    setShowSuggestions(false);
    setTimeout(() => newBrandInputRef.current?.focus(), 0);
  };

  const handleSyncDirectoryFromSheet = async () => {
    const rawUrl = directorySheetUrl.trim();
    if (!rawUrl) return;
    setSyncingDirectory(true);
    setDirectoryStatus(null);
    try {
      const csvUrl = toGoogleSheetCsvUrl(rawUrl);
      const res = await fetch(csvUrl);
      if (!res.ok) throw new Error('Unable to read Google Sheet');
      const text = await res.text();
      if (text.trim().startsWith('<')) {
        throw new Error('Sheet is private — set sharing to "Anyone with the link can view".');
      }
      const parsed = parseCatalogCsv(text);
      if (parsed.length === 0) {
        throw new Error('No valid medicine rows found in the sheet.');
      }
      setCustomCatalog(parsed);
      setDirectoryStatus(
        `Synced ${parsed.length} medicines from your online Google Sheet directory.`
      );
    } catch (err) {
      setDirectoryStatus(
        err instanceof Error
          ? err.message
          : 'Could not fetch Google Sheet. Ensure it is shared publicly.'
      );
    } finally {
      setSyncingDirectory(false);
    }
  };

  const handleCopyDirectoryScript = () => {
    navigator.clipboard.writeText(CENTRAL_DIRECTORY_SCRIPT);
    setCopiedDirScript(true);
    setTimeout(() => setCopiedDirScript(false), 2000);
  };

  const handleUpdateQty = (id: string, qtyStr: string) => {
    const quantity = Math.max(0, Number.parseInt(qtyStr || '0', 10) || 0);
    onChangeMedicines(
      medicines.map((item) => {
        if (item.id !== id) return item;
        const status: StockStatus =
          quantity === 0 ? 'Out of Stock' : quantity <= 10 ? 'Low Stock' : 'In Stock';
        return { ...item, quantity, status };
      })
    );
  };

  const handleUpdatePrice = (id: string, field: 'ptrPrice' | 'ptcPrice', val: string) => {
    const num = Math.max(0, Number.parseFloat(val || '0') || 0);
    onChangeMedicines(
      medicines.map((item) => (item.id === id ? { ...item, [field]: num } : item))
    );
  };

  const handleUpdateStatus = (id: string, status: StockStatus) => {
    onChangeMedicines(
      medicines.map((item) => {
        if (item.id !== id) return item;
        const quantity = status === 'Out of Stock' ? 0 : item.quantity === 0 ? 15 : item.quantity;
        return { ...item, status, quantity };
      })
    );
  };

  const handleDelete = (id: string) => {
    onChangeMedicines(medicines.filter((item) => item.id !== id));
  };

  const realCount = medicines.filter((m) => !isSampleId(m.id)).length;
  const sampleRowCount = useMemo(
    () => medicines.filter((m) => isSampleId(m.id)).length,
    [medicines]
  );

  const handleClearSampleRows = () => {
    onChangeMedicines(medicines.filter((m) => !m.id.startsWith('med-')));
  };

  const handleLoadSampleRows = () => {
    onChangeMedicines(DEFAULT_MEDICINES);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const parsed = parseCsvLines(reader.result);
        if (parsed.length > 0) {
          onChangeMedicines(importMode === 'replace' ? parsed : [...parsed, ...medicines]);
          setImportFeedback(
            `${importMode === 'replace' ? 'Replaced weekly stock with' : 'Added'} ${parsed.length} medicines from ${file.name}.`
          );
          setShowCsvModal(false);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleCatalogUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const parsed = parseCatalogCsv(reader.result);
        if (parsed.length > 0) {
          setCustomCatalog(parsed);
          setImportFeedback(
            `Loaded ${parsed.length} items into your Autocomplete Dictionary from ${file.name}.`
          );
        }
      }
    };
    reader.readAsText(file);
  };

  const handleApplyPastedCsv = () => {
    const parsed = parseCsvLines(pasteText);
    if (parsed.length === 0) return;
    onChangeMedicines(importMode === 'replace' ? parsed : [...parsed, ...medicines]);
    setImportFeedback(
      `${importMode === 'replace' ? 'Replaced weekly stock with' : 'Added'} ${parsed.length} medicines.`
    );
    setPasteText('');
    setShowCsvModal(false);
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_DATA], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pharmacy_weekly_stock_sample.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header & Weekly Freshness */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            {tr(`${storeName}: medicine stock / ${storeName}: दवा स्टॉक`, lang)}
          </h1>
        </div>

      </div>

      <HelpBox mode="phone" {...HELP_STEP2} />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 space-y-6 lg:space-y-0">
      <div className="min-w-0 space-y-6">
      {importFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between">
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* Add medicine box: name, company, pack + qty side by side, (PTR + PTC), Add */}
      <form id="add-medicine" onSubmit={handleAddMedicine} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-base font-semibold text-slate-900">Add medicine / दवा जोड़ें</p>
          {realCount < 5
            ? <p className="text-sm font-semibold text-amber-700">{tr(`${realCount} of 5 added · ${5 - realCount} more needed / 5 में से ${realCount} · ${5 - realCount} और चाहिए`, lang)}</p>
            : <p className="text-sm font-semibold text-emerald-700">{tr(`${realCount} added ✓ · go to next step / ${realCount} जोड़ी ✓ · आगे बढ़ें`, lang)}</p>}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
          <div className="relative col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">Medicine name * / दवा का नाम *</label>
            <input ref={newBrandInputRef} type="text" required value={newBrand} autoComplete="off"
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onKeyDown={handleBrandKeyDown}
              onChange={(e) => { setNewBrand(e.target.value); setShowSuggestions(true); }}
              placeholder="e.g. para / जैसे para"
              className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
            {showSuggestions && brandSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-30 divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {brandSuggestions.map((cat, idx) => (
                  <button key={`${cat.barcode}-${cat.brandName}-manual`}
                    ref={(el) => { brandOptionRefs.current[idx] = el; }}
                    type="button" onMouseDown={() => handleSelectSuggestion(cat)}
                    className={`w-full px-3 py-2.5 text-left ${idx === brandActiveIdx ? 'bg-teal-50' : 'hover:bg-slate-50'}`}>
                    <span className="block text-sm font-medium text-slate-900">{cat.brandName}</span>
                    <span className="block text-xs text-slate-500 truncate">{[cat.genericName, cat.manufacturer].filter(Boolean).join(' · ')}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {isHospital && (
            <div className="col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">Salt / सॉल्ट</label>
              <input type="text" value={newGeneric} onChange={(e) => setNewGeneric(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
          )}
          <div className="col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">Company / कंपनी</label>
            <input type="text" value={newManufacturer} onChange={(e) => setNewManufacturer(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Pack / पैक</label>
            <input type="text" value={newPack} onChange={(e) => setNewPack(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Qty / मात्रा</label>
            <input ref={newQtyInputRef} type="text" inputMode="numeric" pattern="[0-9]*" value={newQty}
              onChange={(e) => setNewQty(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums" />
          </div>
          <div className="col-span-2 flex flex-wrap gap-1.5 lg:hidden">
            {PACK_CHIPS.map((c) => (
              <button key={c} type="button" onClick={() => setNewPack(c)}
                className={`px-2.5 py-1.5 text-xs rounded-full border ${newPack === c ? 'border-teal-600 text-teal-800 bg-teal-50' : 'border-slate-300 text-slate-600 bg-white'}`}>{c}</button>
            ))}
          </div>
          {isHospital && (
            <>
              <div className="lg:col-span-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">PTR ₹</label>
                <input type="text" inputMode="decimal" value={newPtr} onChange={(e) => setNewPtr(e.target.value.replace(/[^0-9.]/g, ''))} className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums" />
              </div>
              <div className="lg:col-span-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">PTC ₹</label>
                <input type="text" inputMode="decimal" value={newPtc} onChange={(e) => setNewPtc(e.target.value.replace(/[^0-9.]/g, ''))} className="w-full px-3 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums" />
              </div>
            </>
          )}
          <div className="col-span-2 lg:col-span-12">
            <button type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-3 text-base font-semibold text-slate-800 bg-white border-2 border-slate-800 rounded-lg hover:bg-slate-50">
              <Plus className="w-4 h-4" />
              Add medicine / दवा जोड़ें
            </button>
          </div>
        </div>
      </form>

      {/* Search & Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your list / अपनी लिस्ट में खोजें"
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="tabular-nums font-medium text-slate-700">
              {filteredMedicines.length} / {medicines.length} items
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 pl-4 pr-1 w-8">#</th>
                <th className="py-2.5 px-4">Medicine / दवा</th>
                {isHospital && <th className="py-2.5 px-4">Salt / सॉल्ट</th>}
                <th className="py-2.5 px-4">Company / कंपनी</th>
                <th className="py-2.5 px-4">Pack / पैक</th>
                <th className="py-2.5 px-4 text-right">Qty / मात्रा</th>
                <th className="py-2.5 px-4">Status / स्थिति</th>
                {isHospital && (
                  <>
                    <th className="py-2.5 px-4 text-right">PTR (₹)</th>
                    <th className="py-2.5 px-4 text-right">PTC (₹)</th>
                  </>
                )}
                <th className="py-2.5 px-4 text-right">Remove / हटाएं</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredMedicines.length === 0 ? (
                <tr>
                  <td
                    colSpan={isHospital ? 10 : 7}
                    className="py-10 px-4 text-center text-slate-500 space-y-2"
                  >
                    <p>No medicines yet. Add one above. / अभी कोई दवा नहीं। ऊपर से जोड़ें।</p>
                    <button
                      type="button"
                      onClick={handleLoadSampleRows} style={{ display: 'none' }}
                      className="text-teal-700 hover:text-teal-900 font-medium underline underline-offset-2"
                    >
                      Load 5 sample medicines to preview
                    </button>
                  </td>
                </tr>
              ) : (
                filteredMedicines.map((item, rowIdx) => {
                  const formBadge = getMedicineFormBadge(item.brandName, item.packSize);
                  return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${getStatusRowClass(item.status)}`}
                  >
                    <td className="py-2.5 pl-4 pr-1 text-slate-500 tabular-nums">{rowIdx + 1}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[10px] font-bold font-mono rounded border shrink-0 ${formBadge.classes}`}
                        >
                          {formBadge.code}
                        </span>
                        <span>{item.brandName}</span>
                        {isSampleId(item.id) && (
                          <span className="text-[10px] font-normal text-amber-700">
                            Sample – delete me
                          </span>
                        )}
                      </div>
                    </td>
                    {isHospital && (
                      <td className="py-2.5 px-4 text-slate-600">{item.genericName}</td>
                    )}
                    <td className="py-2.5 px-4 text-slate-600">{item.manufacturer}</td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {item.packSize}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <input
                        ref={(el) => {
                          tableQtyRefs.current[rowIdx] = el;
                        }}
                        type="number"
                        min={0}
                        step={1}
                        aria-label={`Quantity for ${item.brandName}`}
                        value={item.quantity}
                        onChange={(e) => handleUpdateQty(item.id, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const nextIdx = e.shiftKey ? rowIdx - 1 : rowIdx + 1;
                            tableQtyRefs.current[nextIdx]?.focus();
                            tableQtyRefs.current[nextIdx]?.select();
                          }
                        }}
                        className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        aria-label={`Status for ${item.brandName}`}
                        value={item.status}
                        onChange={(e) =>
                          handleUpdateStatus(item.id, e.target.value as StockStatus)
                        }
                        className={`px-2 py-1 text-xs font-medium rounded border bg-white focus:outline-none ${
                          item.status === 'In Stock'
                            ? 'text-emerald-700 border-emerald-200'
                            : item.status === 'Low Stock'
                            ? 'text-amber-700 border-amber-200'
                            : 'text-rose-700 border-rose-200'
                        }`}
                      >
                        <option value="In Stock">In stock / उपलब्ध</option>
                        <option value="Low Stock">Low stock / कम</option>
                        <option value="Out of Stock">Out of stock / खत्म</option>
                      </select>
                    </td>
                    {isHospital && (
                      <>
                        <td className="py-2.5 px-4 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            aria-label={`PTR for ${item.brandName}`}
                            value={item.ptrPrice}
                            onChange={(e) =>
                              handleUpdatePrice(item.id, 'ptrPrice', e.target.value)
                            }
                            className="w-20 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            aria-label={`PTC for ${item.brandName}`}
                            value={item.ptcPrice}
                            onChange={(e) =>
                              handleUpdatePrice(item.id, 'ptcPrice', e.target.value)
                            }
                            className="w-20 px-2 py-1 text-right text-xs font-mono tabular-nums font-medium border border-slate-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
                          />
                        </td>
                      </>
                    )}
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Remove ${item.brandName}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 self-start">
        <HelpBox mode="desktop" {...HELP_STEP2} />
        {medicines.length > 0 && (
          <button type="button" onClick={() => downloadStockCsv(medicines, storeName, isHospital)}
            className="w-full px-3 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">
            ⬇ Download list (CSV) / लिस्ट डाउनलोड (CSV)
          </button>
        )}

        {realCount >= 5 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm space-y-2">
            <p className="text-slate-600 pb-2 border-b border-dashed border-slate-300"><span>Last updated / अंतिम अपडेट</span>: <b>{new Date(lastUpdatedIso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</b></p>

            <button type="button" onClick={onMarkVerifiedToday}
              className="w-full px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">
              ✓ Mark updated today / आज अपडेट किया
            </button>
          </div>
        )}
      </aside>
      </div>
    </div>
  );
};
