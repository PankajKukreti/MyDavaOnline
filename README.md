# MyDavaOnline — Free Pharmacy Website / मुफ्त फार्मेसी वेबसाइट

Your pharmacy's public page (licence, pharmacist, weekly stock) plus a counter QR poster. It's free and runs on your own Google account.

## Setup (5 min) / सेटअप
1. **Make your copy:** open this link and click **Make a copy**:
   https://docs.google.com/spreadsheets/d/1-lKg6hGKJdD7Ak7lgT6ejcHqr6-MYFw8O6jkj49C28E/copy
2. **Put it online:** in your copy, go to **Extensions → Apps Script → Deploy → New deployment → Web app**. Set Execute as: **Me** and Who has access: **Anyone**, then **Deploy → Allow**.
   (If Google says "unverified app": Advanced → Go to project. It's your own copy.)
   Google will ask for permission 2 times (at Deploy and on first open). This is normal and only happens once. / Google 2 बार अनुमति मांगेगा, यह सामान्य है और सिर्फ एक बार होता है।
3. **Fill it in:** open your web app link (signed in to the same Google account) → tap **✏️ Edit your store** → fill in the 4 steps → print the QR poster for your counter.

Share the plain link (`…/exec`) with customers; it shows only the public page. You'll get a reminder email every Monday to update stock.

## Help / मदद
https://docs.google.com/forms/d/e/1FAIpQLSdB0bL7idBo5jEnumB6RQzQyG17g8YJCfg775MS0XWXm-tWvw/viewform

## Disclaimer / अस्वीकरण
MyDavaOnline is an independent free tool, not a government service. The store owner is responsible for all details shown.
यह स्वतंत्र मुफ्त टूल है, सरकारी सेवा नहीं। जानकारी की ज़िम्मेदारी स्टोर मालिक की है।

## Developers
The React source is in `src/`. Run `npm install --legacy-peer-deps && npm run build`, then copy `dist/index.html` to `Page.html`.
