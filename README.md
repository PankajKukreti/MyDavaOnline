# MyDavaOnline — Free Pharmacy Website / मुफ्त फार्मेसी वेबसाइट

Your pharmacy's public page (licence, pharmacist, weekly stock) plus a counter QR poster. It's free and runs on your own Google account.

## Setup (10 min) / सेटअप
1. Create a new **Google Sheet** → **Extensions → Apps Script**.
2. Paste **Code.gs** into the existing code file.
3. Click **+ → HTML**, type the name **Page** (just `Page`), and paste **Page.html** into it. Save.
4. **Deploy → New deployment → Web app** → Execute as: **Me** · Who has access: **Anyone** → Deploy → Allow.
   (If Google shows "unverified app": Advanced → Go to project. It's your own copy.)
5. Open your link while signed in to the same Google account and tap **✏️ Edit your store** (only you see this button). Fill in Store Setup and Weekly Stock; it saves automatically.
   The plain link (`…/exec`) is the public page. Share that one and put it on the QR.
6. Go to the QR Poster step, print it, and put it at your billing counter.

Update stock every week. You'll get a reminder email every Monday.

## Help / मदद
https://docs.google.com/forms/d/e/1FAIpQLSdB0bL7idBo5jEnumB6RQzQyG17g8YJCfg775MS0XWXm-tWvw/viewform

## Disclaimer / अस्वीकरण
MyDavaOnline is an independent free tool, not a government service. The store owner is responsible for all details shown.
यह स्वतंत्र मुफ्त टूल है, सरकारी सेवा नहीं। जानकारी की ज़िम्मेदारी स्टोर मालिक की है।

## Developers
The React source is in `src/`. Run `npm install --legacy-peer-deps && npm run build`, then copy `dist/index.html` to `Page.html`.
