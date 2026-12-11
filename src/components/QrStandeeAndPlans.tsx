import { ShortLinkBox, SHORT_BASE, SignInButton } from './ShortLinkBox';
import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Printer,
  Copy,
  Check,
  Download,
  ShieldCheck,
  Code2,
  ArrowRight,
  CheckCircle2,
  Globe,
  Palette,
} from 'lucide-react';
import { PORTAL_COPY, PortalLanguage, STATE_PRESETS, StoreProfile } from '../types/pharmacy';
import { getGoogleSiteUrl } from './StoreSetupForm';
import type { MedicineItem } from '../types/pharmacy';
import { useUiLang } from './uiLanguage';
import { isLocal } from '../data/session';
import { buildShareText, sharePictureAndText, shareWhatsApp } from './shareText';
import { makeShareCard } from './shareCard';
import { HelpBox, HELP_STEP4 } from './HelpBox';

interface QrStandeeAndPlansProps {
  profile: StoreProfile;
  portalUrl: string;
  medicineCount: number;
  medicines: MedicineItem[];
  readyIssue?: '' | 'step1' | 'step2';
  onGoStep?: (n: 1 | 2) => void;
  onChangeSiteUrl?: (url: string) => void;
  onSaveSlug?: (slug: string) => void;
}

const APPS_SCRIPT_SNIPPET = `// Free DIY Google Apps Script — Paste inside Extensions > Apps Script
function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  const profile = sheet.getSheetByName('StoreProfile').getRange('A2:H2').getValues()[0];
  const stockRows = sheet.getSheetByName('WeeklyStock').getDataRange().getValues().slice(1);
  const template = HtmlService.createTemplateFromFile('Portal');
  template.store = {
    state: profile[0], type: profile[1], name: profile[2],
    holder: profile[3], license: profile[4], address: profile[5],
    pharmacist: profile[6], regNo: profile[7]
  };
  template.stock = stockRows.filter(r => r[0]);
  return template.evaluate()
    .setTitle(profile[2] + ' — Public Compliance Portal')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Weekly Gmail Auto-Sync Trigger (Optional Paid Add-on for Marg / Vyapar / Busy CSV)
function syncWeeklyStockFromGmail() {
  const threads = GmailApp.search('label:UPFSDA-Stock has:attachment newer_than:7d', 0, 1);
  if (!threads.length) return;
  const msg = threads[0].getMessages().pop();
  const csvAttachment = msg.getAttachments().find(a => a.getName().endsWith('.csv'));
  if (!csvAttachment) return;
  const rows = Utilities.parseCsv(csvAttachment.getDataAsString());
  const stockSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('WeeklyStock');
  stockSheet.clearContents();
  stockSheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
}`;

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : ['—'];
}

export const QrStandeeAndPlans: React.FC<QrStandeeAndPlansProps> = ({
  profile,
  portalUrl,
  medicineCount,
  medicines,
  readyIssue = '',
  onGoStep,
  onSaveSlug,
}) => {
  const standeeLang: PortalLanguage = useUiLang();
  const local = isLocal();
  const [sharing, setSharing] = useState(false);
  const [lockTap, setLockTap] = useState(false);
  const [posterColor, setPosterColor] = useState<'green' | 'bw'>('green');
  const [qrLinkTarget, setQrLinkTarget] = useState<'google_site' | 'preview' | 'custom'>(
    'preview'
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [selectedService, setSelectedService] = useState<'diy' | 'done_for_you'>('diy');
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [ownerGmail, setOwnerGmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [billingSoftware, setBillingSoftware] = useState('None (Manual / CSV)');
  const [wantCustomDomain, setWantCustomDomain] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  const preset = STATE_PRESETS[profile.statePreset];
  const copy = PORTAL_COPY[standeeLang];

  const googleSiteUrl = getGoogleSiteUrl(profile.storeName, profile.drugLicenseNumbers);
  const customDomainUrl = profile.customDomain?.trim()
    ? `https://${profile.customDomain.trim().replace(/^https?:\/\//, '')}`
    : '';

  const effectiveUrl = local ? '' : portalUrl;
  const printedLink = profile.shortSlug
    ? SHORT_BASE.replace('https://', '') + profile.shortSlug
    : customDomainUrl.replace(/^https?:\/\//, '');

  const storeTitle = profile.storeName || 'Your Medical Store Name';
  const licenseText = profile.drugLicenseNumbers || 'Form 20 / Form 21 Pending';
  const holderText = profile.licenseHolderName || 'Licence Holder (Pending)';
  const pharmacistText = `${profile.pharmacistName || 'Registered Pharmacist'} (${
    profile.pharmacistRegNo || 'Reg. Pending'
  })`;
  const addressText = profile.address || 'Licensed Premises Address Pending';
  const updatedText = new Date(profile.lastUpdatedIso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(effectiveUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  const handleShare = async () => {
    const text = buildShareText(profile, medicines, standeeLang);
    const svg = qrWrapperRef.current?.querySelector('svg');
    if (!effectiveUrl || !svg) { shareWhatsApp(text); return; } // before sign-in/link: text only
    setSharing(true);
    try {
      const png = await makeShareCard(svg, profile.storeName || '', effectiveUrl, standeeLang);
      await sharePictureAndText(png, 'qr.png', text);
    } finally { setSharing(false); }
  };

  const handleDownloadA4PosterPng = (mode: 'print' | 'save' = 'print') => {
    const svg = qrWrapperRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const qrImg = new Image();
    const photoImg = new Image();

    qrImg.onload = () => {
      // Standard A4 Portrait at 150 DPI: 1240 x 1754 px
      const W = 1240;
      const H = 1754;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isGreen = posterColor === 'green';
      const primary = isGreen ? '#115e59' : '#0f172a';
      const accentText = isGreen ? '#0f766e' : '#0f172a';
      const headerSub = isGreen ? '#ccfbf1' : '#e2e8f0';
      const borderCol = isGreen ? '#cbd5e1' : '#334155';
      const boxBg = isGreen ? '#f8fafc' : '#ffffff';

      // White A4 paper base
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // Outer A4 poster border
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, W - 72, H - 72);

      // Top Header Banner (same visiting-card layout as the public page)
      ctx.fillStyle = primary;
      ctx.fillRect(36, 36, W - 72, 290);
      ctx.textAlign = 'left';
      let tx = 90;
      if (photoImg.complete && photoImg.naturalWidth) {
        const r = 85, cx = 90 + r, cy = 36 + 150;
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
        const sc = Math.max((2 * r) / photoImg.naturalWidth, (2 * r) / photoImg.naturalHeight);
        const pw = photoImg.naturalWidth * sc, ph = photoImg.naturalHeight * sc;
        ctx.drawImage(photoImg, cx - pw / 2, cy - ph / 2, pw, ph);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        tx = cx + r + 40;
      }
      const tw = W - 72 - tx - 30;
      ctx.fillStyle = headerSub;
      ctx.font = '600 22px "Public Sans", Arial, sans-serif';
      ctx.fillText((standeeLang === 'hi' ? `${preset.authorityShort} दिशानिर्देशों के अनुसार` : `As per ${preset.authorityShort} guidelines`), tx, 92, tw);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 50px "Plus Jakarta Sans", Arial, sans-serif';
      const storeLines = wrapCanvasText(ctx, storeTitle, tw).slice(0, 2);
      let ty = 150;
      storeLines.forEach((line) => { ctx.fillText(line, tx, ty, tw); ty += 56; });
      ctx.font = '500 26px "Public Sans", Arial, sans-serif';
      ctx.fillText(`${copy.pharmacistSection}: ${profile.pharmacistName || ''}`, tx, ty, tw); ty += 34;
      ctx.fillStyle = headerSub;
      ctx.font = '500 22px "Public Sans", Arial, sans-serif';
      ctx.fillText(`${copy.pharmacistReg}: ${profile.pharmacistRegNo || ''}`, tx, ty, tw); ty += 32;
      ctx.fillText(`${profile.storeType === 'hospital' ? copy.hospitalBadge : copy.retailBadge} · ${copy.lastUpdated}: ${updatedText}`, tx, Math.min(ty, 312), tw);
      ctx.textAlign = 'center';

      // Scan Instruction Section
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
      const titleLines = wrapCanvasText(ctx, copy.standeeTitle, W - 160);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, 395 + idx * 38);
      });

      ctx.fillStyle = '#475569';
      ctx.font = '400 22px "Public Sans", Arial, sans-serif';
      const subLines = wrapCanvasText(ctx, copy.standeeSubtitle, W - 180);
      subLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, 465 + idx * 32);
      });

      // QR Code Frame
      const qrBoxSize = 500;
      const qrBoxX = (W - qrBoxSize) / 2;
      const qrBoxY = 535;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
      ctx.strokeStyle = primary;
      ctx.lineWidth = 4;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      ctx.drawImage(qrImg, qrBoxX + 30, qrBoxY + 30, qrBoxSize - 60, qrBoxSize - 60);

      // Website Link pill-free callout below QR
      ctx.fillStyle = accentText;
      ctx.font = '600 24px "JetBrains Mono", monospace';
      if (printedLink) ctx.fillText(printedLink, W / 2, 1085, W - 140);

      // Details Box for Mandatory Wall Display Info
      const infoX = 96;
      const infoY = 1135;
      const infoW = W - 192;
      const infoH = 470;
      ctx.fillStyle = boxBg;
      ctx.fillRect(infoX, infoY, infoW, infoH);
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2;
      ctx.strokeRect(infoX, infoY, infoW, infoH);

      ctx.textAlign = 'left';
      const labelX = infoX + 40;
      const valueX = infoX + 330;
      const maxValW = infoW - 370;
      let cursorY = infoY + 62;

      const rows: Array<{ label: string; value: string; mono?: boolean }> = [
        { label: 'Drug Licence No(s).', value: licenseText, mono: true },
        { label: 'Licence Holder', value: holderText },
        { label: 'Registered Pharmacist', value: pharmacistText },
        { label: 'Premises Address', value: addressText },
        {
          label: 'Weekly Stock Status',
          value: `Updated ${updatedText} · ${medicineCount} Medicines Listed`,
        },
      ];

      rows.forEach((row) => {
        ctx.fillStyle = '#475569';
        ctx.font = '600 22px "Public Sans", Arial, sans-serif';
        ctx.fillText(row.label, labelX, cursorY);

        ctx.fillStyle = '#0f172a';
        ctx.font = row.mono
          ? '600 21px "JetBrains Mono", monospace'
          : '500 22px "Public Sans", Arial, sans-serif';
        const wrapped = wrapCanvasText(ctx, row.value, maxValW);
        wrapped.slice(0, 3).forEach((wLine, idx) => {
          ctx.fillText(wLine, valueX, cursorY + idx * 30);
        });
        cursorY += Math.max(1, Math.min(3, wrapped.length)) * 32 + 34;
      });

      // Footer
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = '500 20px "Public Sans", Arial, sans-serif';
      ctx.fillText(
        `${preset.circularNote} · Made with MyDavaOnline`,
        W / 2,
        1675,
        W - 140
      );

      const pngUrl = canvas.toDataURL('image/png');
      if (mode === 'save') {
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `${(profile.storeName || 'pharmacy').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr-poster.png`;
        link.click();
        return;
      }
      printPosterImage(pngUrl);
    };

    const startDraw = () => {
      qrImg.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgData)))}`;
    };
    if (profile.pharmacistPhotoUrl) {
      photoImg.onload = startDraw;
      photoImg.onerror = startDraw;
      photoImg.src = profile.pharmacistPhotoUrl;
    } else {
      startDraw();
    }
  };

  const handleSubmitConcierge = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderSubmitted(true);
  };

  const estimatedTotal =
    500 +
    (billingSoftware !== 'None (Manual / CSV)' ? 500 : 0) +
    (wantCustomDomain ? 500 : 0) +
    (profile.storeType === 'hospital' ? 1000 : 0);

  const handleCopyOrderSummary = () => {
    const targetUrl = wantCustomDomain && customDomainUrl ? customDomainUrl : googleSiteUrl;
    const summary = [
      `MyDavaOnline Paid Setup Request (₹${estimatedTotal} One-Time)`,
      `Store: ${storeTitle}`,
      `Drug Licence: ${licenseText}`,
      `Address: ${addressText}`,
      `Site Link: ${targetUrl}`,
      `Chemist Gmail: ${ownerGmail}`,
      `WhatsApp: ${ownerPhone}`,
      `Billing Sync: ${billingSoftware}`,
    ].join('\n');
    navigator.clipboard.writeText(summary);
    setCopiedOrder(true);
    setTimeout(() => setCopiedOrder(false), 2000);
  };

  const isGreen = posterColor === 'green';

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Section Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-teal-700 tracking-wide">
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            {standeeLang === 'hi' ? `${profile.storeName || 'आपका स्टोर'}: लिंक और QR` : `${profile.storeName || 'Your store'}: link and QR`}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Confirm your link, then print the QR for your counter. / लिंक कन्फर्म करें, फिर काउंटर के लिए QR प्रिंट करें।
          </p>
        </div>

      </div>

      <div className="max-w-[620px] space-y-6">
        <HelpBox {...HELP_STEP4} />
        <ShortLinkBox profile={profile} onSave={(slug) => onSaveSlug?.(slug)} readyIssue={readyIssue} onGoStep={onGoStep} />
        <div className="space-y-3">
          <p className="no-print font-semibold text-base text-slate-800">2. Your QR poster / 2. आपका QR पोस्टर</p>
          {!effectiveUrl && (
            <p className="no-print text-sm font-semibold text-amber-700">🔒 {local ? 'Sign in and confirm your link to unlock your poster. / पोस्टर के लिए साइन इन करें और लिंक कन्फर्म करें।' : 'Confirm your link above to unlock your poster. / पोस्टर के लिए ऊपर लिंक कन्फर्म करें।'}</p>
          )}
          <div className={`no-print flex flex-wrap items-center justify-between gap-2 ${effectiveUrl ? '' : 'hidden'}`}>
            {/* Link Target Toggle */}
            <div className="hidden">
              <button
                type="button"
                onClick={() => setQrLinkTarget('google_site')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  qrLinkTarget === 'google_site'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Google Site URL
              </button>
              <button
                type="button"
                onClick={() => setQrLinkTarget('preview')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  qrLinkTarget === 'preview'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Live Test
              </button>
              {customDomainUrl && (
                <button
                  type="button"
                  onClick={() => setQrLinkTarget('custom')}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    qrLinkTarget === 'custom'
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Custom Domain
                </button>
              )}
            </div>

            {/* Color & Language Controls */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPosterColor('green')}
                  className={`inline-flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    posterColor === 'green'
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  <Palette className="w-3 h-3" />
                  Colour / रंगीन
                </button>
                <button
                  type="button"
                  onClick={() => setPosterColor('bw')}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    posterColor === 'bw'
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  B&amp;W / ब्लैक-व्हाइट
                </button>
              </div>


            </div>
          </div>

          {/* Printable A4 Wall Poster Sheet */}
          <div
            className={`print-only-area bg-white rounded-xl overflow-hidden text-center border ${effectiveUrl ? '' : 'opacity-40 grayscale pointer-events-none select-none'} ${
              isGreen ? 'border-slate-300' : 'border-slate-900'
            }`}
          >
            <div className={`px-6 py-5 text-white text-left ${isGreen ? 'bg-teal-800' : 'bg-slate-950'}`}>
              <p className={`text-[11px] font-medium ${isGreen ? 'text-teal-100' : 'text-slate-200'}`}>
                {standeeLang === 'hi' ? `${preset.authorityShort} दिशानिर्देशों के अनुसार` : `As per ${preset.authorityShort} guidelines`}
              </p>
              <div className="flex items-center gap-4 mt-2">
                {profile.pharmacistPhotoUrl && (
                  <img src={profile.pharmacistPhotoUrl} alt="" className="w-20 h-20 rounded-full object-cover border-4 border-white/80 shrink-0" />
                )}
                <div className="min-w-0">
                  <h2 className="text-2xl font-bold break-words line-clamp-2">{storeTitle}</h2>
                  <p className="text-sm mt-0.5">{copy.pharmacistSection}: <b>{profile.pharmacistName}</b></p>
                  <p className={`text-xs ${isGreen ? 'text-teal-100' : 'text-slate-300'}`}>{copy.pharmacistReg}: {profile.pharmacistRegNo}</p>
                </div>
              </div>
              <p className={`text-xs mt-3 ${isGreen ? 'text-teal-100' : 'text-slate-300'}`}>
                {profile.storeType === 'hospital' ? copy.hospitalBadge : copy.retailBadge} · {copy.lastUpdated}: {updatedText}
              </p>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs font-bold text-slate-900 tracking-wide">
                  {copy.standeeTitle}
                </p>
                <p className="text-xs text-slate-600 mt-1">{copy.standeeSubtitle}</p>
              </div>

              <div
                ref={qrWrapperRef}
                className={`inline-flex p-4 bg-white border-2 rounded-xl ${
                  isGreen ? 'border-teal-800' : 'border-slate-950'
                }`}
              >
                {effectiveUrl ? <QRCodeSVG
                  value={effectiveUrl}
                  size={188}
                  level="M"
                  includeMargin={false}
                  fgColor="#0f172a"
                /> : (
                  <p className="w-[188px] h-[188px] flex items-center justify-center text-sm font-semibold text-slate-700">
                    {local ? 'Sign in to create your QR / QR बनाने के लिए साइन इन करें' : 'Your QR appears here after step 1 ↑ / चरण 1 के बाद QR यहां दिखेगा ↑'}
                  </p>
                )}
              </div>

              <p
                className={`font-mono text-xs font-semibold break-all ${
                  isGreen ? 'text-teal-800' : 'text-slate-950'
                }`}
              >
                {printedLink}
              </p>

              {/* Complete Wall Compliance Box */}
              <dl
                className={`text-left text-xs rounded-lg p-4 border space-y-2 ${
                  isGreen
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-white border-slate-400'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Drug Licence No(s): / ड्रग लाइसेंस नं.:</dt>
                  <dd className="font-mono font-semibold text-slate-900 text-left line-clamp-3 break-words">
                    {licenseText}
                  </dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Licence Holder: / लाइसेंस धारक:</dt>
                  <dd className="font-medium text-slate-900 text-left line-clamp-3">{holderText}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Registered Pharmacist: / फार्मासिस्ट:</dt>
                  <dd className="font-medium text-slate-900 text-left line-clamp-3">{pharmacistText}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Premises Address: / पता:</dt>
                  <dd className="text-slate-800 text-left line-clamp-3">{addressText}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pt-1.5 border-t border-slate-200">
                  <dt className="text-slate-500 font-medium shrink-0">Weekly Stock: / साप्ताहिक स्टॉक:</dt>
                  <dd className="font-mono text-[11px] text-slate-800 text-left line-clamp-3 tabular-nums">
                    {standeeLang === 'hi' ? `अपडेट ${updatedText} · ${medicineCount} दवाइयां` : `Updated ${updatedText} · ${medicineCount} medicines`}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          <button type="button" onClick={() => (effectiveUrl ? handleDownloadA4PosterPng('print') : setLockTap(true))}
            className={`no-print w-full inline-flex items-center justify-center gap-2 px-5 py-4 text-base font-semibold rounded-xl ${effectiveUrl ? 'text-white bg-teal-700 hover:bg-teal-800' : 'text-slate-500 bg-slate-200'}`}>
            <Printer className="w-5 h-5" />
            Print QR poster / QR पोस्टर प्रिंट करें
          </button>
          <div className="no-print grid grid-cols-2 gap-2">
            <button type="button" onClick={() => (effectiveUrl ? handleDownloadA4PosterPng('save') : setLockTap(true))}
              className={`px-3 py-3 text-sm font-medium rounded-xl border ${effectiveUrl ? 'text-slate-700 bg-white border-slate-300' : 'text-slate-500 bg-slate-100 border-slate-200'}`}>
              ⬇ Save as image / फोटो सेव करें
            </button>
            <button type="button" disabled={sharing} onClick={handleShare}
              className="px-3 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl">
              📤 Share on WhatsApp / WhatsApp पर भेजें
            </button>
          </div>
          {!effectiveUrl && lockTap && (
            <div className="no-print space-y-2">
              <p className="text-sm font-semibold text-amber-800">{local ? 'Sign in to get your QR. / QR के लिए साइन इन करें।' : 'Confirm your link above to get your QR. / QR के लिए ऊपर लिंक कन्फर्म करें।'}</p>
              {local && <SignInButton />}
            </div>
          )}
          {!effectiveUrl && <p className="no-print text-xs text-slate-500">Share sends your details as text. / शेयर से आपकी जानकारी टेक्स्ट में जाएगी।</p>}
        </div>


      </div>
    </div>
  );
};

/** Prints only the poster picture, in this same tab, scaled to one A4 page. */
function printPosterImage(pngUrl: string) {
  document.getElementById('print-poster')?.remove();
  const box = document.createElement('div');
  box.id = 'print-poster';
  const img = new Image();
  img.alt = 'QR poster';
  box.appendChild(img);
  document.body.appendChild(box);
  const done = () => {
    document.body.classList.remove('printing-poster');
    box.remove();
    window.removeEventListener('afterprint', done);
  };
  img.onload = () => {
    document.body.classList.add('printing-poster');
    window.addEventListener('afterprint', done);
    setTimeout(() => { window.print(); setTimeout(done, 60000); }, 200);
  };
  img.src = pngUrl;
}
