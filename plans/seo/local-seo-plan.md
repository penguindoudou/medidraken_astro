# Local SEO Plan — Nyköping, Gnesta, Oxelösund

*Created: 2026-11-27. Supersedes `plans/tasks/task-07-city-pages.md` and `task-08-city-component.md`. Folds in `plans/seo/massage-nykoping-ranking-fix.md`. Those files stay in place for history.*

Location priority: **Nyköping > Gnesta > Oxelösund**. Priority decides how much unique content each town gets and which towns go first. It does not change the structure.

---

## 1. Core principles (the "why" behind the design)

1. **The URL is the location, not a cookie.** Google crawls with no cookies and no localStorage, and it doesn't pass the searcher's query to the site. A visitor searching "akupunktur gnesta" only "arrives in Gnesta" if Google sends them to a URL that *is* the Gnesta page. Each indexable location needs its own static URL with its own title, H1, canonical and schema.
2. **Stored preference is a UX layer on top.** localStorage remembers the chosen town and rewrites links on pages where it has nothing better to go on. Google always sees the static HTML, so this can't hurt rankings. It must never redirect, and never hide or swap the main content.
3. **The general page stays at today's URL; town pages sit under a town prefix.** `/behandling/akupunktur/` keeps its rankings and backlinks and becomes the neutral page with a town picker. Town versions mirror the site structure under the town: `/nykoping/behandling/akupunktur/`. The URL itself carries the town, so remembering it while browsing is just "keep the prefix when the page exists in this town".
4. **Location pages must be really local, not find-and-replace.** Google treats near-identical town pages as doorway pages. It either ignores them ("Duplicate, Google chose a different canonical") or demotes the site. Each location page needs a real local block: address, map, getting there and parking, who treats there and on which days, local FAQ, and local reviews when there are some. Shared sections are fine, but the page has to read as local.
5. **Location pages are shorter than the general page.** The general page is the in-depth topic hub. A location page is local first: local intro, local facts, a short version of the shared sections, and a link to "Läs mer om akupunktur". This avoids four copies of 600 lines of text, and each page has one clear job.
6. **Say honestly what's on offer in each town.** A course that only starts when there's enough demand (tai chi and qigong in Oxelösund) can have a page, but it says so ("startar vid tillräckligt intresse") and has an interest form instead of dates. A page must never show dates or availability that don't exist.

---

## 2. Feedback on the original idea

| Idea | Verdict |
|---|---|
| Reusable location components plus page variables | ✅ Yes. That's the core of the foundation. |
| Visitor from Google "enters with location Nyköping" | ✅ Only through location URLs (principle 1). |
| Location persists while browsing | ✅ Location pages link to their location siblings in static HTML. localStorage covers pages that have no variants. |
| Switch location on every page | ✅ A `LocationSwitcher` with real `<a>` links where variants exist (this also helps internal linking). |
| Neutral 4th state | ✅ That's the existing URL, plus a `LocationPicker`. |
| Existing pages as the base template | ✅ Refactor each page into a content component that takes `location?`. |
| Start with one page (akupunktur) | ✅ But build the **foundation and the pilot together** in one worktree. Abstractions designed before the first real page tend to be wrong. |
| One worktree per section | ✅ Only after the foundation is merged to `main`, or every section branch will conflict. |
| **ALL pages × 3 towns** | ⚠️ **No.** About 50 pages × 4 versions gives about 200 near-duplicates for a site with low search volume. See the tiers below. |

**Reality check from GSC (2026-11-16):** about 70 impressions a month for Nyköping queries, about 34 for Oxelösund, about 3 for Gnesta. "massage oxelösund" is already #1 using just the homepage. The demand is small, so a few strong pages will do more than many thin ones. Gnesta has almost no search demand, so its value comes from Google Business Profile and word of mouth more than from page count.

---

## 3. Page tiers

| Tier | Pages | Treatment |
|---|---|---|
| **T1: Full location variants** (general + town versions) | Behandling: akupunktur, medicinsk-kinesisk-massage, oljemassage (all 3 towns). För företag: halsa-pa-arbetsplatsen, foretagsevent (all 3 towns). Kurser: tai-chi, medicinsk-qigong (all 3 towns: Nyköping and Gnesta have running courses; Oxelösund is "kurs startar vid tillräckligt intresse" with an interest form). Upplevelser: skraddarsydda-halsodagar, workshops. | Town route under `src/pages/[town]/…` plus unique local copy |
| **T1b: Town hubs** | `/nykoping/`, `/gnesta/`, `/oxelosund/` | One page per town: "Akupunktur, massage & qigong i Gnesta". Address, map, entrance photo, directions, everything offered there, links to that town's T1 pages. The URL parent of every town page, so it ships with the pilot. Target for each Google Business Profile's website link. |
| **T2: Nyköping-primary, no variants (for now)** | Symptom (about 22 pages), Hälsomål (6), section index pages | One URL, made **clearly Nyköping-first** like the competitor that ranks #1 for "ont i nacken nyköping": town in title, H1, one H2 and 2–3 natural body sentences, plus the Nyköping address and entrance photo. Below that, a shared `ThreeClinics` block naming Gnesta and Oxelösund with links to their hubs. Gnesta/Oxelösund versions of a symptom page only when GSC shows demand for that town. |
| **T3: Light touch** | Start, Om oss, Kontakt, Presentkort, Friskvårdsbidrag, Artiklar | Start and Kontakt already name all three towns. Add links to the three hubs. Om oss: one paragraph about the three clinics and hub links, no variants. |
| **Excluded** | `/upplevelser/halsoresor/`, `/legal/*` | Unchanged |

---

## 4. Technical design

### URL pattern: town first
```
/behandling/akupunktur/              ← general (neutral), unchanged URL
/nykoping/                           ← hub (breadcrumb parent)
/nykoping/behandling/akupunktur/
/gnesta/behandling/akupunktur/
/oxelosund/behandling/akupunktur/
```
Why town first rather than `/behandling/akupunktur/nykoping/`: Google weighs the order of words in a URL barely if at all, so the choice is about the site, and town first wins on that:
- **Remembering the town is built into the URL.** The link rule is "add `/nykoping` in front if this page exists in Nyköping, otherwise use the general URL".
- **Breadcrumbs make sense:** Nyköping › Behandling › Akupunktur. The hub is the real parent.
- **Per-town reporting is free:** filter GSC by the URL prefix `/gnesta/`.
- **One folder per town in code:** `src/pages/[town]/index.astro` and `src/pages/[town]/behandling/akupunktur.astro`, each with `getStaticPaths()` limited to the towns that offer it and `export const prerender = true`. Existing static routes take priority, so nothing else moves.

The cost: the general page isn't the URL parent of its town versions. That's harmless because they link to each other.

### Files (foundation)
| File | Purpose |
|---|---|
| `src/data/locations.ts` | Single source per town: `slug`, `name`, `inName` ("i Nyköping"), `priority`, address (re-exported from `site.ts`), `geo`, `gbpUrl`, `entrancePhoto` (+ alt text with street address), `parking`, `transit`, `landmarks`, `offers: ServiceKey[]`. **No person or weekday tied to a town** (see P0.2). The copy says "tider efter överenskommelse". |
| `src/data/localized-pages.ts` | Registry: which base paths have which location variants. Generated from per-section files (`src/data/localized/behandling.ts`, …) so parallel worktrees don't conflict on one shared list |
| `src/lib/location.ts` | `localizeHref(href, loc)` (returns the location variant if one exists, otherwise the original), `getLocationPaths(serviceKey)` (only towns in `offers`), `locationFromPath()` |
| `src/lib/location-schema.ts` | `HealthAndBeautyBusiness` JSON-LD per town (`@id: /#location-nykoping`, address, geo, `parentOrganization → /#organization`) plus a `Service` builder with `areaServed` / `provider → location @id` |
| `src/content.config.ts` + `src/content/local/<service>/<town>.md` | Unique local copy: frontmatter (title, description, h1, intro, faq[]) plus a markdown body for the local text. Validated with a zod schema |
| `src/components/local/LocationSwitcher.astro` | Pills: Alla orter · Nyköping · Gnesta · Oxelösund. Real links where variants exist, otherwise it only sets the preference |
| `src/components/local/LocationPicker.astro` | Three cards on general pages: "Var vill du bli behandlad?" |
| `src/components/local/LocationInfo.astro` | Address, door description, hours, entrance photo, map embed; "Så tar du dig hit" with Med bil (parking) and Med buss eller tåg (stops, walking-route fold-outs, Sörmlandstrafiken link) |
| `src/components/local/LocalFAQ.astro` | FAQ plus FAQPage schema (reuse the `SymptomFAQ` pattern) |
| `src/components/local/LocalCTA.astro` | Booking button → `/kontakt/?subject=…&location=gnesta#tidsbokning` (kontakt already reads `?location=`) |
| `src/components/local/ThreeClinics.astro` | The T2 block: three cards (photo, address, map link, hub link), Nyköping first |
| `src/scripts/location-preference.ts` | Saves the town to localStorage (in try/catch). On location pages it saves the page's own town. On other pages it reads the stored town and (a) highlights it in the switcher, (b) rewrites internal hrefs with `localizeHref`, (c) personalises the CTA. Never redirects |
| `BaseLayout.astro` | New optional props `location`, `extraSchema`. The canonical stays self-referencing (each location page canonicalises to itself, **not** to the general page) |

### Cannibalization handling
- Today the general akupunktur title is "Akupunktur i Nyköping & Gnesta…" and ranks #8 for "akupunktur nyköping".
- **Stage 1 (launch):** keep the general title, launch the three location pages, and track with `npm run gsc:track`.
- **Stage 2 (after 3–4 weeks):** when Google ranks `/nykoping/behandling/akupunktur/` for "akupunktur nyköping", make the general title town-neutral ("Akupunktur mot smärta & stress – Nyköping, Gnesta, Oxelösund"). Town names go into lists, not an "X i Stad" pairing (see `cannibalization-playbook.md`).
- **Rollback:** if the Nyköping page hasn't taken over after about 6 weeks, 301 `/nykoping/behandling/akupunktur/` → the general page and treat the general page as Nyköping-primary, as in the old task-07 model.

### Off-site (the biggest lever for the local map pack)
- One **Google Business Profile per address**, each linking to its town hub (or the main service page for that town). Consistent NAP (name, address, phone) everywhere.
- Ask for reviews per profile. Gnesta reviews matter most given the priority.

---

## 5. Workflow

- **Before worktree 1:** commit this plan, the baseline file and the hours fix on `main`. A new worktree starts from the last commit, so uncommitted files won't be in it.
- **Worktree 1:** `local-seo/foundation-akupunktur` runs F1–F7 and A1–A7 together and merges to `main`.
- **Then one worktree per section**, branched from the updated `main`: `local-seo/behandling`, `local-seo/hubs`, `local-seo/for-foretag`, `local-seo/kurser`, `local-seo/upplevelser`, `local-seo/tier2`.
- Each section PR: refactor → variants → copy → QA → deploy → `gsc:request-index` → note in `plans/work-log.md`.
- Don't run more than one section worktree at a time until the second section is merged. That's when we'll know whether the foundation holds up.

---

## 6. Subtasks

### Phase 0: Inputs (owner: you, before writing copy)
- [x] **P0.1** Services per town: akupunktur, massage and company services in all 3 towns; courses run in Nyköping + Gnesta and are advertised in Oxelösund, starting when there's enough demand (owner, 2026-11-27)
- [x] **P0.2** People and days (narrowed 2026-11-29): don't tie a specific person or weekday to a town, since nobody is fixed to a place and it would go stale. Saying the clinics are run by Linnea and Johannes is fine (builds trust). Fixed dates only when they come in as dynamic data, like course dates from Google Sheets (`scripts/fetch-courses.js`).
- [x] **P0.2a** Company services: at the 3 clinics; visits to workplaces can be arranged on request. No home visits for private customers. För-företag town pages lead with the clinic and mention on-site visits on request. They are not pages for a wider service area.
- [x] **P0.5** Baseline saved: `plans/seo/local-seo-baseline-2026-11-27.md`
- [x] **P0.2b** Per town: parking, bus/train, nearby landmarks, what makes the clinic easy to find. Researched 2026-11-27 and in `locations.ts` (verified facts only; walking times rounded). Owner answers 2026-11-28: Nyköping — recommend the Culturum (library) car park, usually vacant spaces (it is paid: municipal red-zone car park per nykoping.se, checked 2026-11-28, so the copy says so; no rates on the site); step-free access is not mentioned at all (there are stairs; don't claim accessibility). Gnesta — park directly outside; treatments are in the clinic's own behandlingsstuga on the plot (not said on the site: that the owners live there, or that sessions sometimes happen in the main house/outdoors). Oxelösund — own large car park right outside, free for customers for the whole visit. Note: Gnesta has no direct pendeltåg to Stockholm (line 48 runs Gnesta–Södertälje only), so don't claim one.
- [x] **P0.3** Google Business Profile links (from owner, 2026-11-27). These differ from the `mapUrl` values in `site.ts` today:
  - Gnesta: https://share.google/UeCFn0hr0UjRQ6WS0
  - Nyköping: https://share.google/bMk8jJ8olPRi7MIwV
  - Oxelösund: https://share.google/eTKmJNVB0IrVfMd5i
- [x] **P0.3a** All 3 profiles' "Webbplats" link → medidraken.com (homepage). Switch each one to its town hub once the hub has real content (Phase 3, H2). Watch the baseline: "massage oxelösund" is #1 from the homepage today.
- [ ] **P0.3b** Owner: set each profile's hours to every day 09–20 and, if the category offers it, mark it as by appointment only.
- [x] **P0.3c** Full Maps profile data (owner, 2026-11-27). Goes into `locations.ts` in F1:

  | Clinic | Stable link (`hasMap` / `sameAs`) | Share link (buttons) | Profile pin |
  |---|---|---|---|
  | Nyköping | `https://maps.google.com/?cid=14491629792738829674` | https://maps.app.goo.gl/BKP4Ex3tJ4FTAni99 | 58.7539233, 17.0129832 |
  | Gnesta | `https://maps.google.com/?cid=1076983961258570872` | https://maps.app.goo.gl/Y7awbQKqkZfX5KyS9 | 59.0426694, 17.3161085 |
  | Oxelösund | `https://maps.google.com/?cid=12914674605422547507` | https://maps.app.goo.gl/TPmmKJZzmoXeRrMm8 | 58.6746785, 17.1114411 |

  The CID is the second hex value in each place URL (`…:0xef23734e79c3478` etc.), converted to decimal.
- [x] **P0.3d** Done 2026-11-27: the schema `geo` now uses the profile pins. The owner also refined the pins in the profiles; once Google shows the new positions, re-copy them if they moved noticeably. Original note: **the site's coordinates were 700–970 m from the profile pins** (Nyköping 713 m, Gnesta 967 m, Oxelösund 924 m). The schema `geo` in BaseLayout was copied from the map embeds' camera position, not from the clinic. Open each profile in Maps and check that the pin sits on the entrance. If it does, F4 uses the profile pins. If it doesn't, move the pin in the profile first.
- [x] **P0.3e** Done 2026-11-27: `site.ts` `embedUrl` and `mapUrl` now point to the 3 business profiles (Nyköping embed zoomed in to street level). Original note: the map embeds in `site.ts` (`embedUrl`) show the **street address**, not the business profile: their place IDs differ from the profiles'. So the map on the site shows a bare address with no name, reviews or photos. Owner: in Google Maps, open each profile → Dela → Bädda in en karta → copy the `src="…"` URL. F1 swaps those in.
- [x] **P0.3f** 2026-11-29: switched the primary category of the Nyköping and Gnesta profiles from Tai Chi-skola to **Massageterapeut**. Oxelösund already had it.
  - **Why:** the primary category is the strongest map-pack signal, and massage has the most local demand. Shown as "Tai Chi-skola", the Gnesta profile was missing from the "massage" pack (baseline snapshot, 2026-11-29).
  - **Check 2026-12-27 to 2027-01-10:** GBP search terms and calls per profile, plus a new Google.se snapshot compared with the baseline.
- [~] **P0.3b** Entrance photos: Nyköping done 2026-11-27 (landscape shot showing Rockbaren and Brovakten, EXIF stripped, `src/assets/images/locations/nykoping-entrance.jpg`); Gnesta and Oxelösund as soon as you have a decent shot. They can be swapped later because the components read them from `locations.ts`. Upload the same photos to each GBP too.
- [ ] **P0.4** Any reviews or testimonials tied to a town

### Phase 1: Foundation + akupunktur pilot (worktree 1)
- [x] **F1** `src/data/locations.ts` (re-uses `siteConfig.addresses`, adds slug/inName/geo/offers/etc.). Town slugs/names live in `src/data/towns.ts` (no imports, safe for client scripts and node tests). Also holds the `services` catalog and `HOURS_TEXT`.
- [x] **F2** `src/lib/location.ts` plus the registry (`src/data/localized-pages.ts` spreads `src/data/localized/<section>.ts`). Tests: `npm run test:location` (`scripts/tests/location.test.ts`, node --test with native TS)
- [x] **F3** `content.config.ts` `local` collection with zod schema (`src/content/local/<service>/<town>.md`, hubs in `hub/<town>.md`)
- [x] **F4** Clinic schema (done: `src/lib/location-schema.ts`; homepage output unchanged except descriptions, hasMap/sameAs → cid links, url → hubs, Nyköping image → entrance photo). `BaseLayout.astro` already defines all 3 clinics (`MedicalBusiness` with `@id` `/#nykoping`, `/#gnesta`, `/#oxelosund`), but outputs them **only on the homepage** (checked 2026-11-27). Keep the homepage as it is. Only:
  - output the matching clinic on its town pages and hub too (the Gnesta pages get the Gnesta clinic), so each town page carries its own clinic data;
  - build those 3 objects from `locations.ts` instead of three hand-copied blocks;
  - set `hasMap`/`sameAs` to the GBP links from P0.3;
  - point each clinic's `url` to its hub once the hub exists;
  - add an `extraSchema` prop so a town page can add a `Service` (e.g. Akupunktur) whose `provider` is `{"@id": ".../#gnesta"}`. That reference is what tells Google "this page is about the Gnesta clinic"; today every page describes all three equally.
  - ✅ Hours fixed 2026-11-27: the schema now says every day 09–20, matching the page text (by appointment).
  - ✅ 2026-11-28 (owner): hours are framed as usual, not fixed: "Vanligtvis alla dagar mellan kl. 09:00 och 20:00, men vi är flexibla…" (always written 09:00/20:00). Only in the Tider box (`HOURS_TEXT`) and the hours FAQ; other body text and the schema description just say "efter överenskommelse".
  - Use the profile pins for `geo` (after P0.3d).
  - Build each clinic's description from the town's `offers`. Oxelösund keeps Tai Chi and Qigong (advertised, starting when there's enough demand).
  - Courses: **no per-town status flag**. Use the pattern the course pages already have (`kurser/tai-chi/index.astro:421`, `helgkurser.astro:359`): when there are upcoming dates, show `CourseScheduleTable`; when there aren't, show "inga schemalagda starter just nu" plus the interest options, and always encourage people to register interest. The town pages filter `courses.json` by `location`, so a town's state follows the course sheet automatically. Add an Oxelösund row in the sheet and the Oxelösund page shows the dates, with no code change. Same for all 3 towns (owner agreed, 2026-11-27).
- [x] **F5** Components in `src/components/local/`: LocationSwitcher, LocationPicker, LocationInfo, Breadcrumbs (+ BreadcrumbList schema). LocalFAQ → reuses `SymptomFAQ` (already emits FAQPage). LocalCTA → `bookingHref({subject, sub, town})` helper instead of a component.
- [ ] **F5b** (Phase 5, courses) Extract the existing "schedule or interest" block from the tai chi and qigong pages into one `CourseAvailability` component with a `town?` prop. It filters by town and adds `&location=<town>` to the interest and booking links (kontakt already reads it). The general pages keep showing all towns, with the "Ort" column. Optional: `Event` schema for each dated course, never for interest-only.
- [x] **F6** `src/scripts/location-preference.ts`, loaded from BaseLayout. Town pages set `<html data-town>`; links with `data-no-localize` are left alone; `data-set-town` stores a choice ("" = Alla orter clears it). Also adds `?location=` to /kontakt/ links. Verified in a browser 2026-11-27.
- [x] **F7** Sitemap: the 6 town URLs appear; `astro.config.mjs` gives them priority 0.7
- [x] **A1** Split into `src/components/services/akupunktur/*` (Hero, Conditions, HowItWorks, Practitioner, CTA, FAQ). Normalised HTML diff vs. before: identical apart from entity encoding, comments and the new script tag.
- [x] **A2** General page: `LocationSwitcher` under the hero, `LocationPicker` cards above the CTA
- [x] **A2b** Minimal hubs `src/pages/[town]/index.astro`: hero, switcher, offers grouped (behandlingar/kurser/företag), LocationInfo
- [x] **A3** `src/pages/[town]/behandling/akupunktur.astro` (skips "Hur fungerar" to stay shorter; links to the general page instead)
- [~] **A4** Local copy written (Nyköping most depth) for the 3 akupunktur pages and 3 hubs. **Owner: Swedish tone review still to do.**
- [ ] **A5** QA (done 2026-11-27 except Rich Results Test, which needs the live URL): `npm run build`; check each of the 4 pages for a unique title/description/H1, self canonical, valid JSON-LD (Rich Results Test), the switcher keeps you in your town when navigating, links from a location page stay in that town, the kontakt form preselects the town, mobile layout
- [ ] **A6** Deploy, run `gsc:request-index` for the 3 new URLs, add a work-log entry
- [ ] **A7** Retro: what was awkward in the foundation? Fix it before the next section. Write a short "how to localize a page" checklist at the bottom of this file

### Phase 2: Behandling (worktree `local-seo/behandling`)
- [ ] **B1** medicinsk-kinesisk-massage: variants plus the unchecked steps from `massage-nykoping-ranking-fix.md` (the H1/intro work now belongs on `/nykoping/`; anchor-text changes point to the location pages)
- [ ] **B2** oljemassage variants (only the towns where it's offered)
- [ ] **B3** `/behandling/` index: LocalAvailability and switcher. Also give it a real title: today it renders as just "Behandling | Medidraken". An older note in the page suggested "Behandlingar i Nyköping & Gnesta | Akupunktur & Medicinsk Kinesisk Massage | Medidraken". Before using it, shorten it (87 characters; the playbook says ~60) and check it against the "X i Stad" rule in `cannibalization-playbook.md`, since this is a general page.
- [ ] **B4** Stage-2 title change for akupunktur, if GSC supports it

### Phase 2b: Nyköping-first symptom pages (small, can run right after the pilot)
- [ ] **N1** Add `ThreeClinics` to `SymptomCTA.astro` (one change covers every symptom page)
- [ ] **N2** Per symptom page: Nyköping in H1 + one H2 + 2–3 natural body sentences (title already has it on most). Start with the pages GSC shows impressions for (nacke, rygg, huvudvärk). Use the competitor pattern as the bar, not as text to copy.
- [ ] **N3** After 4–6 weeks, decide from GSC which symptoms deserve Gnesta/Oxelösund versions

### Phase 3: Town hubs, filled out (worktree `local-seo/hubs`)
- [ ] **H1** Fill out the 3 hubs with everything offered in that town; link from Start, Kontakt, Om oss and the Footer
- [ ] **H2** Point each Google Business Profile at its hub (manual, owner)

### Phase 4: För företag → Phase 5: Kurser → Phase 6: Upplevelser
One worktree each, same recipe as Phase 2. For courses, create only the towns where courses run.
Course venues (owner, 2026-11-28): Tai Chi and Qigong run outdoors when the weather is nice in all three towns. Nyköping and Oxelösund have good indoor venues, so make those a selling point there. Gnesta: outdoors in fine weather. Already in `locations.ts` as `courseNote` and shown on the hubs; reuse it on the course town pages.

### Phase 7: Tier 2 (worktree `local-seo/tier2`)
- [ ] **T1** Add `LocalAvailability` and the preference-aware CTA to `SymptomCTA.astro` (covers all symptom pages in one change) and to the Hälsomål pages
- [ ] **T2** Review GSC monthly and promote a T2 page to T1 only when it shows town-qualified impressions

### Phase 8: Tier 3
- [ ] **S1** Om oss: a "Våra mottagningar" section with hub links. Start: hub links. Kontakt: link each address card to its hub

---

## 7. Backlog (later, when the owner is ready)
- [ ] **DataForSEO rank tracking.** Today we can't see what a searcher **in Nyköping** sees: the owner's Chrome is placed in Gnesta, and headless tools get a captcha. DataForSEO works pay-as-you-go (no subscription, $50 minimum deposit, about $0.0006 per organic results page; Maps and Local Finder are billed separately, so check current prices). Its `location_name` gives a true Nyköping, Gnesta or Oxelösund view. Plan: a small `scripts/serp/` tracker for the queries in `plans/gsc-tracked.json`, recording organic top 10 plus the map pack per town, stored next to the GSC data. Pricing and test notes: `plans/tooling/web-research-review.md` and `web-research-tests.md`.
  - 2026-12-19: account live (credentials in `~/.config/secrets.env`, $5 credit). Test call `serp/google/organic/live/regular` for "akupunktur nyköping" (location_code 2752, sv) returned real results incl. `local_pack` and `ai_overview`, $0.002. Caveat for the tracker: organic `url`/`domain` came back as Google `google.com/goto?url=…` redirect links, so match our results by title or `breadcrumb`, or test whether a specific `location_name` (e.g. Nyköping) / the advanced endpoint returns plain URLs. Balance check: `GET /v3/appendix/user_data` (free).

## 8. Open questions
None blocking. Owner inputs that improve the pages: Gnesta/Oxelösund entrance photos (Gnesta: the behandlingsstuga); P0.3b (profile hours); P0.4 (reviews).

---

## 9. How to localize a page (from the akupunktur pilot)

1. **Split** the general page into section components under `src/components/services/<service>/`. Sections that differ per town take props (`ctaHref`, `town?`). Diff the general page's HTML before/after (normalised whitespace): it must be unchanged.
2. **Register** the path and towns in `src/data/localized/<section>.ts` (create the file and spread it into `localized-pages.ts` for a new section).
3. **Write copy** in `src/content/local/<service>/<town>.md` (title, description ≤170 chars, h1, heroSubtitle, heroText, introHeading, faq, body). Only verified local facts; no person or weekday tied to the town (P0.2).
4. **Town route** `src/pages/[town]/<same path>.astro`: `prerender = true`, `getStaticPaths()` from `townsFor(BASE_PATH)`, `BaseLayout location={town} extraSchema={[townServiceSchema(...)]}`. Order: hero → LocationSwitcher → Breadcrumbs (hub › page) → local intro + "Läs mer" link to the general page (`data-no-localize`) → LocationInfo → 2–3 shared sections → CTA with `town` → SymptomFAQ with the town FAQ.
5. **General page**: add `LocationSwitcher` under the hero and `LocationPicker` near the CTA.
6. **QA**: `npm run test:location`, build, check each town URL for unique title/description/H1, self canonical, JSON-LD (clinic + Service + BreadcrumbList + FAQPage), sitemap entry, mobile layout.
7. **Launch**: deploy, `npm run gsc:request-index`, `npm run gsc:track -- --add "<service> <town>" --page "<url>"` on launch day, work-log entry.

Retro notes (pilot): keep `src/data/towns.ts` import-free so client code and node tests can use it; in a new worktree run `ln -s ../../../node_modules node_modules` (saves ~720 MB of a nearly full C: drive). This is safe only because `astro.config.mjs` keeps the Vite and Astro caches in each checkout's `.cache/`. Before that change, the shared `node_modules/.vite` broke the dev server with "file does not exist … deps_ssr" 500s. Start the server with `npx astro dev --port 4400 --host 127.0.0.1 --background` (stop/status/logs via `npx astro dev stop|status|logs`). If a page returns 500, read the dev log before restarting; the dev server takes ~15 s to start and a full build ~10 min because of image processing.
