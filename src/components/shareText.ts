// WhatsApp share: store details as plain text + link, and a QR picture card.
import type { MedicineItem, StoreProfile } from '../types/pharmacy';
import { publicLink } from './ShortLinkBox';

export function buildShareText(p: StoreProfile, meds: MedicineItem[], lang: 'en' | 'hi'): string {
  const hi = lang === 'hi';
  const inStock = meds.filter((m) => m.status !== 'Out of Stock' && m.quantity > 0);
  const names = inStock.slice(0, 30).map((m) => m.brandName).join(', ');
  const more = inStock.length > 30 ? (hi ? ` + ${inStock.length - 30} और पेज पर` : ` + ${inStock.length - 30} more on the page`) : '';
  const date = p.lastUpdatedIso ? new Date(p.lastUpdatedIso).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const lines = [
    p.storeName && `*${p.storeName.trim()}*`,
    p.address && `📍 ${p.address.replace(/\s*\n\s*/g, ', ').trim()}`,
    p.drugLicenseNumbers && `📄 ${hi ? 'लाइसेंस' : 'Licence'}: ${p.drugLicenseNumbers.trim()}`,
    p.licenseHolderName && `👤 ${hi ? 'लाइसेंस धारक' : 'Licence holder'}: ${p.licenseHolderName.trim()}`,
    p.pharmacistName && `💊 ${hi ? 'फार्मासिस्ट' : 'Pharmacist'}: ${p.pharmacistName.trim()}${p.pharmacistRegNo ? ` (${hi ? 'रजि.' : 'Reg.'} ${p.pharmacistRegNo.trim()})` : ''}`,
    date && `🕒 ${hi ? 'स्टॉक अपडेट' : 'Stock updated'}: ${date}`,
    inStock.length > 0 && `\n*${hi ? 'उपलब्ध दवाइयां' : 'In stock'} (${inStock.length}):*\n${names}${more}`,
    publicLink(p) && `\n${hi ? 'पूरा पेज' : 'Full page'}: ${publicLink(p)}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function shareWhatsApp(text: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

/** Shares a picture + text through the phone's share sheet; falls back to WhatsApp text. */
export async function sharePictureAndText(png: Blob, fileName: string, text: string) {
  const file = new File([png], fileName, { type: 'image/png' });
  const nav = navigator as any;
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], text }); return; }
    catch (e: any) { if (e?.name === 'AbortError') return; }
  }
  shareWhatsApp(text);
}
