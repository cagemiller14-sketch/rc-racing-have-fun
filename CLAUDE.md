# RC Rush — Multi-Agent & Developer Guide

This repository powers **RC Rush** (`https://rcrush.app`), a vanilla JS + Three.js browser RC racing game deployed on Vercel with Supabase and Stripe.

## Multi-Agent Coordination Rules (Antigravity / Claude / Humans)

1. **Always pull before pushing:** Run `git pull --rebase` (or check `git status` & `git log -n 5`) before committing or pushing so parallel agents never clobber each other's changes.
2. **Stage only your owned files:** Never use blind `git add -A` when multiple agents or edits may be in flight. Explicitly stage the exact files you modified (`git add path/to/file`).
3. **Run the audit & smoke runner before every commit:**
   ```bash
   node scripts/check.mjs
   ```
   This verifies `node --check` on all `js/*.js`, `api/*.js`, `admin/*.js`, and `sw.js`, checks `index.html` markup & JSON-LD, verifies `manifest.webmanifest` and `vercel.json`, ensures zero plaintext promo codes in client JS, verifies all `CRATES.spin` weights sum to 1000, and verifies every car in `CARS` exists in `SHOP`, `CAR_SVG`, `BUILD`, and `LAY`.
4. **Keep cache-busting `?v=` in sync:** Whenever you edit any CSS or JS file loaded by `index.html`, bump its `?v=` query parameter in `index.html` (including `js/news.js?v=` so automatic crash diagnostics report the latest version).
5. **One deploy per update:** Pushing to `main` already deploys to Vercel. Do NOT also run `vercel --prod` or `vercel deploy` for the same update. The free plan allows 100 deploys a day for the whole account. Group small changes into one push, and if Vercel says it is rate limited, stop and tell the owner. Use the CLI only when the GitHub deploy did not happen, once, from the newest `origin/main`.
6. **Respect safety & product rules:**
   - **Do NOT rename cars** in `js/cars.js` — original car names are explicitly kept per owner preference.
   - **Keep Stripe isolation intact:** All RC Rush Stripe checkouts and webhook refund/dispute handlers must stay strictly filtered to `metadata.app === "rc-rush"` so shared Stripe account orders for LayerUp Prints are never touched.
   - **Never put secrets or promo codes in client JS:** Promo codes live server-side in `api/redeem-code.js` (or `PROMO_CODES_JSON` env var).
   - **Update CSP carefully:** If you add a new external CDN or API host, update `Content-Security-Policy` in `vercel.json` (including `connect-src` for `sw.js` Service Worker fetches).
