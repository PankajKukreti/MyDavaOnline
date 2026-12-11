# MyDavaOnline — Free Pharmacy Website / मुफ्त फार्मेसी वेबसाइट
**v14 Clear · 11 Dec 2026**

Your pharmacy's public page (licence, pharmacist, weekly stock) plus a counter QR poster. Free.

## Start / शुरू करें
1. Open **https://mydavaonline.github.io/app** → choose English or हिंदी.
2. Tap **Sign in with Google** (or "Try without sign-in": saved on this device only).
3. Fill the 4 steps. At step 4, sign in, confirm your link (made from your store name), then print or share the QR.

Customers open `mydavaonline.github.io/<your-name>`. To edit later, open `/app` again and sign in with the same Google account.
When your stock is more than 7 days old, the app shows a **Stock update due** banner.

## Try the demo / डेमो देखें
https://mydavaonline.github.io/demo/ (no sign-in; details stay on your phone)

## Help / मदद
https://docs.google.com/forms/d/e/1FAIpQLSdB0bL7idBo5jEnumB6RQzQyG17g8YJCfg775MS0XWXm-tWvw/viewform

## Disclaimer / अस्वीकरण
MyDavaOnline is an independent free tool, not a government service. The store owner is responsible for all details shown.
यह स्वतंत्र मुफ्त टूल है, सरकारी सेवा नहीं। जानकारी की ज़िम्मेदारी स्टोर मालिक की है।

## Developers
- React + Vite source in `src/`. Data: Firebase Auth (Google) + Firestore (`asia-south1`), free Spark plan.
- `stores/{slug}` = `{ ownerUid, profile, medicines, updatedAt }` (public read, owner write). The pharmacist photo is stored inside `profile`.
- `owners/{uid}` = `{ slug, draft }` (draft is used until a short link is picked).
- `catalog/{key}` = shared medicine names (no qty/prices); shown once 2 stores add the same name.
- Security rules: `firestore.rules` (one store per account, size limits, one save per 3 s).
- Terms and Privacy pages: `public-home/about/` (grievance officer: Pankaj Kukreti, pdygsp@gmail.com).
- PDF guide link: set `GUIDE_PDF_URL` in `src/data/session.ts`.
- Build: `npm install --legacy-peer-deps && npm run build` → `site/` folder. Upload the contents of `site/` to the `MyDavaOnline/mydavaonline.github.io` repo.
