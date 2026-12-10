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

interface QrStandeeAndPlansProps {
  profile: StoreProfile;
  portalUrl: string;
  medicineCount: number;
  onChangeSiteUrl?: (url: string) => void;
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
}) => {
  const [standeeLang, setStandeeLang] = useState<PortalLanguage>('en');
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

  const effectiveUrl = customDomainUrl || portalUrl;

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

  const handleDownloadA4PosterPng = () => {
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
      if (customDomainUrl) ctx.fillText(customDomainUrl.replace(/^https?:\/\//, ''), W / 2, 1085, W - 140);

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
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${(profile.storeName || 'pharmacy')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-a4-wall-poster.png`;
      const w = window.open('', '_blank');
      if (w) {
        w.document.write(`<title>QR Poster</title><style>@page{size:A4 portrait;margin:0}html,body{margin:0;height:100%}img{display:block;width:100%;height:100vh;object-fit:contain}</style><body><img src="${pngUrl}" onload="setTimeout(function(){window.print()},300)"></body>`);
        w.document.close();
      } else {
        link.click();
      }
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
            Your QR Poster / आपका QR पोस्टर
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Print it and put it at your billing counter. / इसे प्रिंट करके बिलिंग काउंटर पर लगाएं।
          </p>
        </div>

      </div>

      {/* Main Two-Column Grid: Printable A4 Poster + Service Options */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 space-y-6 lg:space-y-0">
        {/* Printable A4 Wall Poster */}
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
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
                  Green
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
                  B&amp;W
                </button>
              </div>

              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setStandeeLang('en')}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    standeeLang === 'en' ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setStandeeLang('hi')}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    standeeLang === 'hi' ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>
          </div>

          {/* Printable A4 Wall Poster Sheet */}
          <div
            className={`print-only-area bg-white rounded-xl overflow-hidden text-center border ${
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
                <QRCodeSVG
                  value={effectiveUrl}
                  size={188}
                  level="M"
                  includeMargin={false}
                  fgColor="#0f172a"
                />
              </div>

              <p
                className={`font-mono text-xs font-semibold break-all ${
                  isGreen ? 'text-teal-800' : 'text-slate-950'
                }`}
              >
                {customDomainUrl.replace(/^https?:\/\//, '')}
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
                  <dt className="text-slate-500 font-medium shrink-0">Drug Licence No(s):</dt>
                  <dd className="font-mono font-semibold text-slate-900 text-left line-clamp-3 break-words">
                    {licenseText}
                  </dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Licence Holder:</dt>
                  <dd className="font-medium text-slate-900 text-left line-clamp-3">{holderText}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Registered Pharmacist:</dt>
                  <dd className="font-medium text-slate-900 text-left line-clamp-3">{pharmacistText}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium shrink-0">Premises Address:</dt>
                  <dd className="text-slate-800 text-left line-clamp-3">{addressText}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pt-1.5 border-t border-slate-200">
                  <dt className="text-slate-500 font-medium shrink-0">Weekly Stock:</dt>
                  <dd className="font-mono text-[11px] text-slate-800 text-left line-clamp-3 tabular-nums">
                    Updated {updatedText} · {medicineCount} Medicines Listed
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          <button type="button" onClick={handleDownloadA4PosterPng}
            className="no-print w-full inline-flex items-center justify-center gap-2 px-5 py-4 text-base font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800">
            <Printer className="w-5 h-5" />
            Print / Save QR Poster / पोस्टर प्रिंट करें
          </button>
        </div>

        <aside className="no-print space-y-4 lg:sticky lg:top-24 self-start">
        <div className="no-print bg-teal-50 border border-teal-200 rounded-xl p-5 text-sm text-teal-950 space-y-3">
        <p className="font-semibold text-base">Get your website address (free) / अपनी वेबसाइट का पता बनाएं</p>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Copy your store link below. / नीचे का लिंक कॉपी करें।</li>
          <li>Open <b>sites.google.com</b> → <b>Blank site</b> → name it with your store name. / स्टोर के नाम से साइट बनाएं।</li>
          <li><b>Insert → Embed → By URL</b> → paste the link → <b>Insert</b>. Make the box full size.</li>
          <li><b>Publish</b> → choose your web address (e.g. medcare-lucknow) → copy that address and paste it below.</li>
        </ol>
        <div className="flex flex-col sm:flex-row gap-2">
          <input readOnly value={portalUrl} onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 px-3 py-2 bg-white border border-teal-300 rounded-lg font-mono text-xs" />
          <button type="button" onClick={() => { try { navigator.clipboard.writeText(portalUrl); } catch {} setCopiedUrl(true); setTimeout(() => setCopiedUrl(false), 2000); }}
            className="px-4 py-2 font-semibold text-white bg-teal-700 rounded-lg whitespace-nowrap">{copiedUrl ? 'Copied ✓' : 'Copy link'}</button>
        </div>
        <div className="border-t border-dashed border-teal-300 pt-3">
          <label className="block font-semibold mb-1">Your Google Site address (optional) / गूगल साइट का पता</label>
        <input value={profile.customDomain || ''} onChange={(e) => onChangeSiteUrl?.(e.target.value.trim())}
          placeholder="sites.google.com/view/…"
          className="w-full px-3 py-2 bg-white border border-teal-300 rounded-lg" />
        <p className="text-xs text-teal-800">{customDomainUrl ? 'QR poster now uses your Google Site address ✓' : 'Optional — if you skip this, the QR uses your store link.'}</p>
        </div>
      </div>
          <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-4">
            Want us to set it up or connect your billing software? Tap <b>Help / मदद</b> → Contact us.
          </p>
        </aside>
      </div>
    </div>
  );
};
