# Keyword opportunities, December 2026

Which searches are most likely to bring **high-value treatment clients** (akupunktur, massage) to Nyköping, Gnesta and Oxelösund, and what to build for them. Data from 2026-12-19:
- Google Ads search volumes for 489 keywords (DataForSEO, Google Ads, sv), for Sweden, Södermanland County and Nyköping city, plus related-keyword ideas for Södermanland.
- Search Console, last 30 days.
- The first `npm run serp:track` baseline (`plans/gsc-data/serp/serp-2026-12-19.json`): organic top 20, map pack, and Google Maps per town.

How to read the Maps data, and its limits: `scripts/serp/README.md`.

## Method
**Score = monthly searches × intent × fit × winnability.** Lead value is the same for an akupunktur or a massage client (both high-value, and both come back). Courses are scored separately below, at half the lead value for now; company leads are scored down.
- **Searches:** Google Ads, Sweden total, for queries that name a town (whoever searches "massage nyköping" wants Nyköping). For queries without a town, the Nyköping-city figure plus a little for Gnesta and Oxelösund. Small regions bottom out at 10, so a 10 often means "about zero".
- **Intent:** 1 = wants to book this service here. 0.3 = wants something nearby but different (naprapat, kiropraktor). 0.1 = wants information (a bare symptom).
- **Fit:** how well we answer it (we offer medicinsk kinesisk massage and oljemassage, not thai or spa massage).
- **Winnable (0–1):** who holds the map pack and the organic top 10 today, and where our listing stands in Maps.

## Ranked
| # | Query (and close variants) | Searches/mo | Intent | Fit | Winnable today | Score |
|---|---|---|---|---|---|---|
| 1 | massage nyköping (+ "nyköping massage") | ~990 | 1 | 0.9 | 0.35. Medium. Organic: bokadirekt holds 11 of the top 12. Pack: Nyköpings Massage (10 reviews), LUX (14), Myrmans (11). Our listing: Maps #8, **0 reviews**. GSC: homepage at about #23 | **310** |
| 2 | massage gnesta | 140 | 1 | 0.9 | 0.4. Medium-low. Pack: Gnesta Hälsa (9), Gnesta Thai (13), Mighty Flow (15). Ours: Maps **#17**, 1 review. GSC #6.6 | 50 |
| 3 | massage (no town; in Maps, by distance) | ~170 local | 0.8 | 0.9 | 0.4. Medium. Our Maps rank: Nyköping #5, Oxelösund #6, Gnesta #13. Organic is national (yelp, eniro) | 49 |
| 4 | massage oxelösund | 90 | 1 | 0.9 | 0.6. Good. Pack: Massagepunkten (4), Sence (8), Holistic Wellness (9). Ours: Maps #6, 0 reviews. GSC: homepage at #3.2, most of our clicks | 49 |
| 5 | akupunktur nyköping | ~45 (GSC) | 1 | 1 | 0.7. Good. GSC #5–9 (mostly mobile), #1 on some days. Ours: Maps #4. Pack: Edaxkliniken (1 review), Limbra (76), Telge Akupunktur (0) | 32 |
| 6 | kiropraktor nyköping (+ "kiropraktor i nyköping") | ~600 | 0.3 | 0.6 | 0.2. Low. Pack and Maps are all chiropractors. Organic: directories | 22 |
| 7 | akupunktur (no town; in Maps) | ~30 local | 0.8 | 1 | 0.8. Already won in Maps: #1 Nyköping, #1 Oxelösund, #2 Gnesta. Organic is national (KI, 1177-type pages) | 19 |
| 8 | naprapat nyköping (+ "naprapat i nyköping") | ~500 | 0.3 | 0.6 | 0.2. Low. Pack: Naprapat Johanna (10), Kroppsverkstan (37), Muskelakuten (33) | 18 |
| 9 | akupunktur / massage + friskvårdsbidrag | ~30 local (630 national) | 0.6 | 0.9 | 0.4. National SERP (skatteverket, epassi, Stockholm clinics). GSC "akupunktur friskvårdsbidrag" #8.6 on `/friskvardsbidrag/`, but few readers are local | 6 |
| 10 | presentkort nyköping (+ "presentkort massage") | 90 (+390 national) | 0.3 | 0.6 | 0.3. Medium. Weak organic (upplevelsecentralen, eniro, nykoping.se), no pack | 5 |
| 11 | massage trosa / vagnhärad (no clinic there) | 170 + 50 | 0.2 (distance) | 0.9 | 0.1. Very low: no address means no pack. Organic: directories | 4 |
| 12 | stresshantering nyköping | ~50 (Ads 10; GSC 101 impr.) | 0.4 | 0.5 | 0.2. Low. Pack: KBT therapists. GSC #56 | 2 |
| 13 | symptom + town ("ont i nacken nyköping", "ryggskott nyköping"…) | 0 for every one checked | – | – | – | ~0 |
| 14 | symptom alone (ryggskott 14,800 · nackspärr 8,100 · migrän 12,100 · hälsporre 27,100 nationally) | Nyköping share 20–110 | 0.1 | 0.5 | Very low: doktor.se, 1177 and clinic chains | <1 |
| 15 | företagsmassage / massage på jobbet / friskvård företag | 110 / 30 / 70 national, ~0 local | – | – | Too little search to matter; company leads come from outreach, not Google | ~0 |

### Courses (tai chi, qigong): modest value for now
Treatments come first. Course leads are scored at **half** a treatment lead for now; revisit later. Courses and treatments feed each other (course participants book treatments and the other way round).

| Query | Searches/mo | Intent | Fit | Winnable | Lead value | Score | Note |
|---|---|---|---|---|---|---|---|
| tai chi nyköping | 20 | 1 | 1 | 0.8: we hold #1 in the map pack | 0.5 | 8 | Owner: `/kurser/tai-chi/` (later `/nykoping/kurser/tai-chi/`, plan Phase 5) |
| tai chi (no town) | ~30 local (6,600 national, 110 Södermanland) | 0.6 | 1 | 0.6: GSC #4.6, 61 impressions | 0.5 | 5 | **Worth it later**: the largest course search by far |
| qigong (+ "qigong nyköping") | ~20 local (3,600 national, 70 Södermanland) | 0.6 | 1 | 0.5: GSC #5.2 | 0.5 | 3 | **Worth it later**. "qigong helgkurs" already brings clicks (GSC) |
| tai chi / qigong gnesta, oxelösund | 0 | – | – | – | – | ~0 | Courses there sell through the Business Profiles and word of mouth, not search |

At full lead value, "tai chi nyköping" (16) would rank just below "naprapat nyköping".

Not ours, so not scored: thaimassage nyköping (~480 + 210), fysioterapeut/sjukgymnast nyköping (140 each), massage eskilstuna/katrineholm/strängnäs (too far).

## Top 10: which page should own each one
| # | Query | Page that should own it |
|---|---|---|
| 1 | massage nyköping | **New** `/nykoping/behandling/medicinsk-kinesisk-massage/` (plan B1), with "Massage i Nyköping" in the title and H1 (people search "massage", not the service's name), linking to oljemassage. Plus the Nyköping Business Profile (reviews) |
| 2 | massage gnesta | **New** `/gnesta/behandling/medicinsk-kinesisk-massage/` + the Gnesta hub. Plus the Gnesta Business Profile |
| 3 | massage (no town) | The three **Business Profiles**, not a page: reviews, photos, categories |
| 4 | massage oxelösund | **New** `/oxelosund/behandling/medicinsk-kinesisk-massage/`. Until it takes over, keep the homepage as it is: it holds #3 today |
| 5 | akupunktur nyköping | `/nykoping/behandling/akupunktur/` (pilot, in progress) |
| 6 | kiropraktor nyköping | **New** article, e.g. `/artiklar/naprapat-kiropraktor-eller-akupunktur/`: an honest comparison for neck and back pain, with Nyköping in it. A test, because winnability is low |
| 7 | akupunktur (no town) | The Business Profiles (already #1–2). Keep "Akupunktur" as a category on all three |
| 8 | naprapat nyköping | Same article as #6 |
| 9 | friskvårdsbidrag | Existing `/friskvardsbidrag/`, plus one line on every town page ("betala med friskvårdsbidrag"). This helps visitors decide to book; it won't bring rankings |
| 10 | presentkort nyköping | Existing `/presentkort/`: put massage, akupunktur and Nyköping in the title and H1. A cheap change |

## What to build next
1. **Reviews on all three Google Business Profiles first.** In Maps our listings show **no rating** (Nyköping 0 reviews, Oxelösund 0, Gnesta 1), while everyone in the packs has 4–76 reviews. Reviews are the biggest lever for #1–4 and #7, and they cost no development. Ask every client the same way: no gating (see `decisions.md`). This is local-seo-plan P0.4.
2. **Massage town pages right after the akupunktur pilot, Nyköping first.** "massage nyköping" alone is worth more than everything else on the list together. The organic top 10 is mostly bokadirekt category pages, so a real clinic page with local details has room to get in. The homepage stays the Oxelösund page until the town page takes over.
3. **Check the Gnesta profile.** It is #17 in Maps for "massage gnesta" and #13 for "massage" seen from Gnesta, behind clinics with fewer reviews. That is weak even for its distance. Check the pin, the primary category (Massageterapeut since 2026-11-29: give it time, then re-check with `serp:track`), opening hours (P0.3b) and photos.
4. **Don't build symptom × town pages, nearby-town pages or company SEO pages now.** Every symptom + town query had zero volume. That confirms the decision to build them only where GSC shows demand. Trosa and Vagnhärad have no clinic, so no pack and a doorway-page risk. Company massage barely gets searched: reach companies directly.
5. **Courses: keep the tai chi and qigong pages as they are,** and do the course town pages in plan Phase 5 as planned. Revisit later: "tai chi" and "qigong" have real search volume.
6. **Measure:** `npm run serp:track` every two weeks, and `npm run gsc:track -- --add` for each town page on the day it goes live. Reassess this list after 4–6 weeks of the massage pages.

## Caveats
- Google Ads volumes for small places are rough (floor of 10; city and county figures overlap). GSC shows real demand where we already appear: "akupunktur nyköping" has 46 impressions a month where Ads says 40, and "stresshantering nyköping" has 101 where Ads says 10.
- The organic lists come from a non-local Sweden-level view (city-level views were distorted): good for seeing competitors, not our own position. Use GSC for that. Details: `scripts/serp/README.md`.
