# Technical SEO audit, December 2026

Run on 2026-12-19, against `main` (commit `03b3bb2`) and the live site. Search Console data was not available. Fixes are on branch `claude/elegant-fermat-wcg3j6`.

How it was checked: a local build, served with `astro preview` and crawled from the sitemap plus every internal link (57 pages). On live: redirects and headers with `curl`, and Lighthouse 12 (mobile, one run per page, through a proxy, so it is a little slow and not comparable with `performance-log.md`). Not checked: plain `http://` (the session's proxy is HTTPS-only) and the `workers.dev` host.

Out of scope because another session is rebuilding them on `claude/akupunktur-vertical-04d28e`: `BaseLayout.astro`, `src/middleware.ts`, `src/pages/behandling/akupunktur.astro`, `src/pages/index.astro` and the town pages. Findings in those files are listed below for that branch.

## What passed

- **Canonicals:** every page has one absolute, self-referencing `https://www.` canonical with a trailing slash. Query strings (`?subject=`) are left out of it.
- **Redirects:** `medidraken.com` → `www` is one 301 that keeps the path. A missing trailing slash gets a 301. The mapped old `.html` URLs (`taiji.html`, `kontakt.html` …) get a 301.
- **404:** unknown URLs return a real 404 with `noindex`.
- **robots.txt** allows everything and lists the sitemap. **Sitemap:** 54 URLs, all 200, legal pages left out.
- **Titles and descriptions** are unique on every page. **lang:** `sv` on every page, with `og:locale` `sv_SE`. No hreflang, which is right for a site in one language.
- **JSON-LD** parses on every page that has it (homepage clinics, 21 FAQ pages).
- **Images:** every `<Image>` has `quality` and `alt`, and the hero images load eagerly with high priority.
- **Lighthouse (mobile, live):** SEO 100 on all four pages measured. CLS 0.

| Page | Perf | LCP | FCP | TBT |
|---|---|---|---|---|
| `/` | 93 | 3.2 s | 1.1 s | 30 ms |
| `/behandling/akupunktur/` | 95 | 2.7 s | 1.1 s | 130 ms |
| `/behandling/medicinsk-kinesisk-massage/` | 95 | 2.9 s | 1.4 s | 30 ms |
| `/symtom/rygg-landrygg/` | 93 | 3.2 s | 1.0 s | 30 ms |

## Findings, by impact

✅ = fixed on this branch. ➡️ = in a file the akupunktur branch owns.

### High

1. ✅ **Broken internal links (404).** 25 links pointed at old slugs, many of them from the pages that matter most: `/behandling/`, `/symtom/`, the massage, oljemassage, Tai Chi and Qigong pages, `/na-dina-halsomal/` and `/symtom/huvudvark/`. Examples: `/symtom/huvudvark-yrsel/`, `/symtom/somnproblem-insomnia/`, `/na-dina-halsomal/starka-fokus-mental-styrka/`. Fixed in the source, and each old slug now 301s to its page (`astro.config.mjs`) in case it was ever indexed or linked from outside.
   - ➡️ `behandling/akupunktur.astro` on `main` still links to `/symtom/huvudvark-yrsel/` and `/symtom/somnproblem-insomnia` (now covered by the 301s). The rewrite on the akupunktur branch already uses the right URLs.
2. ➡️ **Clinic and organisation schema** (`BaseLayout.astro` on `main`, `src/lib/location-schema.ts` on the akupunktur branch). These matter for local results:
   - `WebSite.potentialAction` is a `SearchAction` to `/?s=…`, but the site has no search. Remove it.
   - The Johannes `ContactPoint` says `"contactOption": "TollFree"` for a mobile number. Remove it.
   - `openingHoursSpecification` says 09:00–20:00 every day for all three clinics. Simon decided on 2026-12-20 that this stays (see `decisions.md`). What's left: check that the three Google Business Profiles show the same hours, since Google trusts neither when they disagree.
   - `medicalSpecialty: ["Acupuncture", …]`: those values are not in schema.org's `MedicalSpecialty` list, so validators warn. Leave it out, or use only listed values.
   - Booking `urlTemplate` is `/kontakt` (a redirect). Use `/kontakt/`.
   - Every clinic's `url` is the homepage. Once the town hubs exist, point each clinic at its hub (`/nykoping/` …).
3. **No BreadcrumbList or Service schema outside the town pages.** Symptom pages are three levels deep (`/symtom/rygg-landrygg/ischias/`), a good fit for breadcrumbs in results. Fix idea: once the akupunktur branch's `extraSchema` prop is on `main`, add a BreadcrumbList built from the URL path to every page, and a `Service` on the massage and oljemassage pages, as that branch does for akupunktur.

### Medium

4. ✅ **Links that take a redirect hop.** 45 internal links had no trailing slash (`/kontakt?subject=…`, `/kurser`, `/kurser/tai-chi` …), so each cost a 301 before the page loaded. All now point to the final URL.
5. ✅ **No H1** on `/kurser/`, `/for-foretag/` and `/upplevelser/`. These hubs open with image cards whose headings are H2s. Each now has a visually hidden H1 (screen readers and Google read it; the page looks the same).
6. ✅ **Render-blocking Alpine.js.** It was loaded from jsDelivr with no `defer`, right after the header, so on a slow phone nothing below the header was parsed or shown until the script had downloaded. It now has `defer`, and is pinned to 3.17.6 instead of `3.x.x`, which the CDN can only cache briefly. Checked in a browser: the mobile menu, the FAQ accordions and the contact form's `?subject=` pre-selection all still work. Five small elements on `/kontakt/` that would now flash before Alpine starts got `x-cloak`.
7. **Mobile LCP is 2.7–3.2 s** in the lab (good is under 2.5 s). The hero images are the LCP element everywhere and are served at one size: 2048 px on the homepage, a 1024 px q95 PNG on symptom pages. Fix idea: give the heroes responsive `widths` and `sizes` and measure on a CF preview, as `performance-log.md` describes. Below the fold, the symptom hub cards serve the full source (the Qigong card is 2556 px, 490 KiB). `widths={[1280]}` would cut that to about a third, but earlier work chose 2–3× display width on purpose for sharpness, so check the look first.
8. **Titles longer than about 65 characters** (Google cuts them off around 60). Twenty pages, for example:
   - `/symtom/ofta-forkyld/` (104): "Ofta Förkyld & Svagt Immunförsvar? | Behandling för Ökad Motståndskraft i Nyköping & Gnesta | Medidraken"
   - `/presentkort/` (95), `/symtom/ledvark-idrottsskador/` (91), `/symtom/rygg-landrygg/akut-ryggont/` (91), `/symtom/somnproblem/` (89), `/symtom/huvudvark/balansproblem/` (88), `/symtom/utbrandhet-trotthet/` (88), `/symtom/huvudvark/` (87).
   - Fix idea: put the main term and the town first, and drop the second town and slogans. Leave this to the symptom-page phase of `local-seo-plan.md` (T2, "Nyköping-first"), which rewrites these titles anyway. Changing them twice would muddle the Search Console comparison.
   - Weak short titles: "Behandling", "Kontakt", "Om oss", "Symtom & Besvär", "Nå Dina Hälsomål". `/behandling/` matters most: it could be "Behandlingar: akupunktur och kinesisk massage". This belongs with the Behandling phase.
   - Eight descriptions are over 160 characters (`/kurser/tai-chi/veckokurser/` 185, `/symtom/huvudvark/migran/` 185 …). Trim them in the same pass.
9. **Old URLs not yet redirected.** Only about 15 old URLs are mapped. Other old pages (for example `om-oss.html`, `presentkort.html`, `behandling/akupunktur.html`) return 404. Whether Google or other sites still have any of them can only be seen in Search Console (Pages → Not found). Fix idea: run `npm run gsc:redirects:broken` locally. Then either map what it finds, or add one middleware rule (`/x.html` → `/x/` when that page exists) once the akupunktur branch's middleware change is merged.

### Low

10. **Sitemap.** `/artiklar/` is in the sitemap but `noindex` while there are no articles, which Search Console reports as an error. Every URL's `lastmod` is the build date, so Google learns to ignore it. Fix idea: in `astro.config.mjs`, add `&& !page.endsWith('/artiklar/')` to the sitemap `filter` until the first article is published (the akupunktur branch edits that same line, so do it after it merges), and drop the `lastmod` line.
11. **Alpine Collapse plugin missing.** 65 elements use `x-collapse`, but the plugin isn't loaded, so accordions open without the animation and the console logs warnings. Fix idea: load `@alpinejs/collapse@3.17.6` with `defer` before Alpine, or remove the attribute. Better still, self-host Alpine from npm, which saves a connection to jsDelivr on every first visit.
12. ✅ `/index.html` returned 404. It now 301s to `/`.
13. ✅ The page title said "Instruktorsutbildning" (missing ö). It now matches its H1. The `/behandling/` description said "smärta and stress". The article schema pointed at a logo file that doesn't exist (`logo.png`; no articles are published yet).
14. ➡️ `<meta name="viewport">` lacks `initial-scale=1` (`BaseLayout.astro`).
15. **Generic link text.** About ten "Läs mer →" links (course and gift-card cards). Google reads the surrounding card, so this is minor. Name the target ("Läs mer om helgkurser") when those pages are next edited.
16. **Accessibility:** colour-contrast failures on the akupunktur and massage pages (Lighthouse accessibility 93). They don't affect ranking directly.
17. **FAQ schema** is on 21 pages. Since 2023 Google shows FAQ rich results only for government and health-authority sites, so expect no visual gain. It is harmless; keep it.
18. **Unverified here:** that `http://` redirects to `https://` in one hop (HSTS with `preload` is set, so browsers already go to https), and that `*.workers.dev` hosts send `noindex` (the akupunktur branch adds this). Check once with `curl -I http://medidraken.com/` from a normal network.
