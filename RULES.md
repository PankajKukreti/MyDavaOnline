# Rules for anyone editing MyDavaOnline (people or AI tools)

Read this first. Change only what was asked.

1. **Only edit files in `src/`.** Never edit `Page.html` or `docs/`: GitHub rebuilds them automatically after every upload.
2. **Don't touch saving, login or links:** `App.tsx` (saveAll, __IS_OWNER__, __DEMO__), `components/ShortLinkBox.tsx`, `components/uiLanguage.ts`, `Code.gs`.
3. **No new services, APIs or AI features.** Don't add Gemini, Firebase, Express or browser-only saving (localStorage) for store data.
4. **Never claim to be official.** No "Verified", "Government", "Approved" or "Inspector portal" wording. Keep the disclaimer.
5. **Bilingual text is written as `English / हिंदी`** (space, slash, space). The language switch depends on this format.
6. **Design rules:**
   - Scannable in 10 seconds; nothing left blank (hide empty fields, no dashes or zeros).
   - One green button per screen (the main next step); other buttons grey or outline.
   - Main work in the centre; help, tips and notices in the right column on desktop.
   - Required fields marked `*` and placed first; a blocked action explains why next to the field.
   - Nothing may cover a button; big tap targets on phones.
7. **No extra buttons or steps.** Keep it simple for a chemist who isn't technical.
8. **Keep every file under 300 lines where possible;** one job per file.
