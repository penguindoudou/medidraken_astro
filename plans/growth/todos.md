# Growth: suggested to-dos per person

Claude does everything it can itself; these are only what needs a person. Ticked when done.

## Simon: one setup sitting (Claude walks you through it), in this order
1. [ ] **Business Profile API access**: request it first, because Google's approval takes days to weeks. Free. Then one sign-in consent so Claude can manage all 3 profiles (posts, photos, review replies, numbers) and build a small dashboard.
2. [ ] **Cloud environment** for `penguindoudou/medidraken_astro` in the Claude app, with `PUBLIC_COURSES_SHEET_URL`. Moves the heavy work off this PC.
3. [ ] **Cloudflare: builds for non-production branches** (Workers & Pages → medidraken → Settings → Build → Branch control). Every pushed branch then gets a preview built on Cloudflare, not on this PC.
4. [ ] **DataForSEO**: sign up with the affiliate link; put `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in `~/.config/secrets.env`.
5. [ ] **End of a day:** double-click `Komprimera WSL-disken.bat` on the desktop (about 15 GB back on C:; it stops WSL).
- [ ] Company email address for the QR codes and SMS texts.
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
