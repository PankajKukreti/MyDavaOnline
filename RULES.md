# Rules for anyone editing MyDavaOnline (people or AI tools)

Read this first. Change only what was asked.

1. **Only edit files in `src/`** (plus `public-home/index.html` for the home page). Never edit `site/` by hand: `npm run build` makes it.
2. **Don't touch saving, login or links:** `data/firebase.ts`, `data/storeApi.ts`, `data/sharedCatalog.ts`, `data/session.ts`, `pages/Boot.tsx`, `firestore.rules`, `components/ShortLinkBox.tsx`, `components/uiLanguage.ts`, and the save part of `App.tsx` (__IS_OWNER__, __DEMO__, __MODE__).
3. **No new services, APIs or AI features.** Store data lives only in Firestore (Firebase Auth + Firestore, free Spark plan). Don't add Firebase Storage, Cloud Functions, Gemini, Express, Apps Script or browser-only saving (localStorage) for real store data (the demo is the only exception).
   Short-link rules must match the Firestore rules: `^[a-z0-9][a-z0-9-]{4,29}$` (5–30 letters), reserved: demo, app, admin, help, about, www, index, 404.
4. **Never claim to be official.** No "Verified", "Government", "Approved" or "Inspector portal" wording. Keep the disclaimer.
5. **Bilingual text is written as `English / हिंदी`** (space, slash, space). The screen shows only ONE language (picked on first visit). Never put " / " inside the English half (use "," or "·"). Keep English short so it fits one line on a phone.
6. **Design rules:**
   - Scannable in 10 seconds; nothing left blank (hide empty fields, no dashes or zeros).
   - One green button per screen (the main next step); other buttons grey or outline.
   - Main work in the centre; help, tips and notices in the right column on desktop.
   - Required fields marked `*` and placed first; a blocked action explains why next to the field.
   - Nothing may cover a button; big tap targets on phones.
7. **No extra buttons or steps.** Keep it simple for a chemist who isn't technical.
8. **Keep every file under 300 lines where possible;** one job per file.

9. **Firestore rules live in `firestore.rules`.** If you change saving, update the rules and paste them in Firebase → Firestore → Rules.
