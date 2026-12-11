// Small picture for WhatsApp: store name, QR, "scan to see…" line, link.
export async function makeShareCard(svg: SVGElement, storeName: string, link: string, lang: 'en' | 'hi'): Promise<Blob> {
  const data = new XMLSerializer().serializeToString(svg);
  const qr = new Image();
  await new Promise<void>((ok, bad) => {
    qr.onload = () => ok(); qr.onerror = () => bad(new Error('qr'));
    qr.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(data)));
  });
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#115e59'; x.fillRect(0, 0, W, 230);
  x.textAlign = 'center';
  x.fillStyle = '#ffffff';
  let size = 72;
  x.font = `700 ${size}px "Plus Jakarta Sans", Arial, sans-serif`;
  while (x.measureText(storeName).width > W - 120 && size > 36) { size -= 4; x.font = `700 ${size}px "Plus Jakarta Sans", Arial, sans-serif`; }
  x.fillText(storeName, W / 2, 140);
  x.drawImage(qr, (W - 620) / 2, 300, 620, 620);
  x.fillStyle = '#0f172a';
  x.font = '600 44px "Public Sans", Arial, sans-serif';
  const line = lang === 'hi' ? 'लाइसेंस, फार्मासिस्ट और स्टॉक देखने के लिए स्कैन करें' : 'Scan to see our licence, pharmacist & stock';
  let ls = 44;
  while (x.measureText(line).width > W - 100 && ls > 28) { ls -= 2; x.font = `600 ${ls}px "Public Sans", Arial, sans-serif`; }
  x.fillText(line, W / 2, 1020);
  x.fillStyle = '#0f766e';
  x.font = '600 40px "JetBrains Mono", monospace';
  x.fillText(link.replace('https://', ''), W / 2, 1110, W - 100);
  x.fillStyle = '#64748b';
  x.font = '400 28px "Public Sans", Arial, sans-serif';
  x.fillText('MyDavaOnline', W / 2, 1290);
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error('png'))), 'image/png'));
}
