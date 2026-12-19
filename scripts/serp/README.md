# SERP tracker

Who holds the spots on Google.se for our queries, via DataForSEO: the organic top 20 and the map pack, plus the Google Maps top 20 **seen from Nyköping, Gnesta and Oxelösund**. Our own organic position comes from GSC (`scripts/gsc/`), which measures real searchers. This tool shows the competition around it and where our Maps listings stand in each town.

```bash
source ~/.config/secrets.env       # DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD (or put them in .env)
npm run serp:track -- --dry-run   # list the calls and the estimated cost, spend nothing
npm run serp:track                # organic live + Maps in the standard queue (a few minutes)
npm run serp:track -- --live      # Maps live too: done at once, Maps costs ~3x
npm run serp:track -- --collect   # after a Maps timeout: fetch the queued (already paid) tasks
npm run serp:track -- --compare   # diff the last two snapshots again (no API calls)
npm run serp:test                 # offline tests
```

## Queries
`queries.json`: every query gets one organic call. `maps` lists the towns to record the Maps list from: a town-name query from its own town, and the queries without a town name (`massage`, `akupunktur`, `naprapat`) from all three (`tai chi` from Nyköping and Gnesta, where courses run), because there the searcher's position decides the list. Queries in `plans/gsc-tracked.json` are added automatically (organic only). Why each query is tracked: `plans/seo/keyword-opportunities-2026-12.md`.

## What the data can and can't tell (tests on 2026-12-19)
- **Organic is fetched live, at Sweden level.** City-level locations (coordinates or a city name) and the standard queue both returned distorted organic lists: deep pages ("sida 5", `?page=5`) and look-alike places (Oxie, Öxnevalla, Oxhagen for "massage oxelösund"). The live Sweden-level list for "massage nyköping" matched the owner's Chrome snapshot of 2026-11-29 almost exactly (`plans/seo/local-seo-baseline-2026-11-27.md`).
- **The organic list is a non-local view.** No setting showed medidraken.com in the top 20 for "akupunktur nyköping" (desktop or mobile), while GSC shows real, mostly mobile searchers seeing us at #5–9 there, and at #1 on some days (likely the local listing). Google lifts nearby businesses for searchers in town. So use the organic list for **who the competitors are and how that changes**, and GSC for **our own position**.
- **Maps is per town and looks right:** the same lists in live and queued runs, with our three listings where we would expect them.

## Output
- `plans/gsc-data/serp/serp-YYYY-MM-DD.json` (gitignored, like the GSC data). One record per query with `town: "se"`: the `organic` top 20 (rank, title, URL, domain), `localPack` and `features` (AI overview, PAA…). One record per query and town with `maps` (rank, name, category, rating, reviews, website, address).
- The console shows our positions per query (organic, map pack, Maps per town), then what changed since the previous snapshot: our organic, pack and Maps rank, the domains entering or leaving the top 10, a new #1, and a changed map pack.

## Cost per run
Prices checked 2026-12-19 (`GET /v3/appendix/user_data`, free): $0.002 per live call, $0.0006 per queued call. Organic is billed per 10 results, so a top 20 counts as 2 calls.

| Current list: 22 organic (top 20) + 20 Maps | Per run | Weekly for a year |
|---|---|---|
| Default (organic live, Maps queued) | $0.10 | about $5.20 |
| `--live` | $0.13 | about $6.70 |

The script prints its estimate before it spends anything, refuses to run if the balance is lower, and stores the actual cost and the remaining balance in each snapshot.

## Notes
- **Goto links:** live organic URLs come back as `google.com/goto?url=…`. One request to `www.google.com/goto` answers with a 302 to the real URL, but after a burst of them Google starts answering with a JS page, from the IP this runs from. So by default only links whose breadcrumb points at medidraken.com are resolved, 1.5 s apart. The rest keep the breadcrumb (host + visible path, `urlSource: "breadcrumb"`) and the title, which is enough to track who ranks. `--resolve-all` resolves every link.
- **Location:** organic uses `location_code` 2752 (Sweden); Maps uses `location_coordinate` `lat,lng,14z` around each town centre (coordinates in `queries.json`).
- **Device:** desktop by default. Add `"device": "mobile"` to a query to check mobile.
- Our listing is matched by the domain `medidraken.com` or "Medidraken" in the title.
