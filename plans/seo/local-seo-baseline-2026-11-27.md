# Local SEO Baseline: 2026-11-27 (before launch)

Snapshot: `plans/gsc-data/gsc-keywords-2026-11-27.json` (last 30 days: 2026-10-28 → 2026-11-27).
The whole site had 580 impressions and 17 clicks across 157 query/page rows.

Compare against this after each section launches (`npm run gsc:track -- --compare plans/gsc-data/gsc-keywords-2026-11-27.json <new>`).
Columns: query | page Google showed | impressions | clicks | avg position.

## Nyköping (80 impressions, 3 clicks)
| Query | Page | Impr | Clicks | Pos |
|---|---|---|---|---|
| akupunktur nyköping | /behandling/akupunktur/ | 20 | 1 | 7.4 |
| akupunktur nyköping | / | 3 | 0 | 12.0 |
| massage nyköping | / | 12 | 2 | 43.3 |
| stresshantering nyköping | /na-dina-halsomal/minska-stress-hitta-inre-lugn/ | 14 | 0 | 38.4 |
| stresshantering nyköping | /for-foretag/samarbeten-halsoforetag/ | 9 | 0 | 91.7 |
| stresshantering nyköping | /symtom/utbrandhet-trotthet/ | 6 | 0 | 65.8 |
| medial vägledning nyköping | /kontakt/ | 8 | 0 | 40.0 |
| healing sessioner nyköping | /na-dina-halsomal/minska-stress-hitta-inre-lugn/ | 3 | 0 | 13.0 |
| företagshälsovård nyköping | /for-foretag/halsa-pa-arbetsplatsen/ | 1 | 0 | 43.0 |
| kick off nyköping | /for-foretag/foretagsevent-aktiviteter/ | 1 | 0 | 6.0 |
| presentkort nyköping | /presentkort/ | 1 | 0 | 26.0 |
| rygg o ledkliniken nyköping | /symtom/rygg-landrygg/akut-ryggont/ | 1 | 0 | 14.0 |

## Gnesta (8 impressions, 0 clicks)
| Query | Page | Impr | Clicks | Pos |
|---|---|---|---|---|
| massage gnesta | / | 7 | 0 | 3.3 |
| massör gnesta | / | 1 | 0 | 17.0 |

## Oxelösund (34 impressions, 5 clicks)
| Query | Page | Impr | Clicks | Pos |
|---|---|---|---|---|
| massage oxelösund | / (www + non-www) | 26 | 5 | 1.0–1.6 |
| massage oxelösund | /kontakt/ | 6 | 0 | 1.0 |
| massage oxelösund | /behandling/akupunktur/ | 1 | 0 | 1.0 |
| massage oxelösund | /upplevelser/ | 1 | 0 | 1.0 |

## Target queries with zero impressions today
These are the queries the town pages are built for. Zero is the baseline.
- akupunktur gnesta · akupunktur oxelösund
- massage nyköping on the massage page (today only the homepage shows, at position 43)
- ont i nacken nyköping (and other symptom + Nyköping queries)
- tai chi nyköping · tai chi gnesta · qigong nyköping · qigong gnesta
- företagsmassage / friskvård företag + any town

## What this tells us
- **Akupunktur Nyköping is the strongest start** (position 7.4 on the right page), so the pilot has something to measure against.
- **Every massage query lands on the homepage**, never on the massage page. Town massage pages should take those over.
- **Gnesta and Oxelösund already rank top 3 from the homepage**, because there's almost no competition. Town pages should keep that and add clicks.
- **We don't show up at all for "ont i nacken nyköping"**, so symptom pages need the Nyköping-first rewrite (plan Phase 2b).

## Google.se snapshot, 2026-11-29

These were read live in the owner's Chrome. **Google placed the browser in Gnesta**, so map packs reflect a Gnesta searcher, and a Nyköping searcher may see a different pack. Method: `.claude/skills/local-research/SKILL.md`.

**"massage nyköping"** (`hl=sv&gl=se`; the same with `pws=0`)
- Map pack: LUX Massage 4.7 (14), Kroppsverkstan 5.0 (35, category *Kiropraktor*), Nyköpings Massage 4.4 (10).
- Organic top 10: bokadirekt.se/massage/nykoping · solhojden.net · nypan.se · limbra.se · bokadirekt/nykopings-massage · deerone.se · namastedintid.se · bokadirekt (page 7) · timecenter.se/spa · nykopingsguiden.se.
- The page also had 4 ads at the top, 2 at the bottom, and an AI overview.
- **Medidraken is in neither the pack nor the top 10.** This matches GSC (homepage at an average position of 43). The fix is planned in local-seo-plan B1 and P0.3f.

**"massage"** (no town, `pws=0`, Gnesta location)
- Map pack: all Gnesta businesses (Gnesta Thai Massage, Mighty Flow, Gnesta Hälsa).
- *Medidraken Hälsans Mottagning* appears only under "Relaterade webbplatser", with category **Tai Chi-skola**, and not in the massage pack. That's a sign the Gnesta profile's primary category keeps it out of massage results (plan P0.3f).

## When to track
Add each query with `npm run gsc:track -- --add "<query>" --page "<new url>"` **on the day its page goes live** (plan step A6). Its 28-day measurement window counts from that date, not from today.
