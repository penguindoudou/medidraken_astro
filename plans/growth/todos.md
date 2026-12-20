# Growth: suggested to-dos per person

Claude does everything it can itself; these are only what needs a person. Ticked when done.

## Simon: one setup sitting (Claude walks you through it), in this order
1. [x] **Business Profile API access**: requested 2026-12-19, case 2-0116000042249, waiting on Google (7–10 business days; see `gbp-api.md`). Request it first, because Google's approval takes days to weeks. Free. Then one sign-in consent so Claude can manage all 3 profiles (posts, photos, review replies, numbers) and build a small dashboard.
2. [x] **Cloud environment** `medidraken` (default, Full network) for `penguindoudou/medidraken_astro`, with `PUBLIC_COURSES_SHEET_URL` (2026-12-19). Moves the heavy work off this PC.
3. [x] **Cloudflare: builds for non-production branches**, on 2026-12-19 via the API (token `CLOUDFLARE_BUILDS_TOKEN`; trigger "Deploy non-production branches": `*` except `main`, `npx wrangler versions upload`, same env vars). Production stays `main`. Every pushed branch then gets a preview built on Cloudflare, not on this PC.
4. [x] **DataForSEO**: account set up 2026-12-19, `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in `~/.config/secrets.env`, $5 starting credit (no top-up needed yet; minimum top-up $50).
5. [ ] **End of a day:** double-click `Compact WSL disk.bat` on the desktop (about 15 GB back on C:; it stops WSL).
- [x] Company email: info@medidraken.com (on the site).
- [ ] When convenient (2 min): in Cloudflare → API Tokens, edit the token behind `CLOUDFLARE_BUILDS_TOKEN` and add *Account Analytics: Read*, so `npm run leads` can read the lead counts.
- [ ] Optional, later: photos of the clinics (Gnesta behandlingsstuga, Oxelösund entrance).

## Linnea and Johannes (after a treatment, about 30 seconds)
- [ ] Send the ready-made review SMS to **every** client after a visit (text and links are coming; one per clinic).
- [ ] Put the QR card for reviews at each clinic.

## Claude (in progress or next)
- [ ] Akupunktur vertical: design, UX and SEO, preview + draft PR (session "akupunktur")
- [ ] Review kit: one short link per clinic to its Google review form, QR cards (PDF), SMS texts. Links to all 3 profiles on the hubs and on Kontakt.
- [ ] Lead counting: form sends and phone clicks per page and town, no personal data
- [ ] Rank tracker (DataForSEO), weekly, from Nyköping, Gnesta and Oxelösund
- [ ] Business Profile: audit, then the routine and dashboard once the API is approved
- [x] Review-page upgrade (PR #11, 20 Dec): screen recordings played too fast to follow (Simon, 20 Dec, on the sticky-bar card; the preview link was clearer). Now about half speed, with a "try it on the preview" button by each.
