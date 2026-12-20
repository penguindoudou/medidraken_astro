# Getting to the clinics, and naming residential areas (Nyköping), December 2026

Researched 2026-12-20 for PR #3 (`claude/akupunktur-vertical-04d28e`). Two questions:
1. Are the "how to get here" facts on PR #3 right?
2. Should the Nyköping page also name the big residential areas, with the bus line to the clinic?

**Short answers.**
1. Mostly right: every walking time matches Google Maps. Fix three things: one wrong street name (Stadshuset route), one overclaim about which Gnesta and Trosa buses stop at Stockholmsvägen, and one Maps link that opens a different route than the steps describe. Gnesta has an unmentioned stop 4 minutes from the door (Frejaskolan).
2. Not as its own list. The search value is close to zero, and a block of place names is exactly what Google's spam policy calls keyword stuffing. Do the cheap, useful version instead: in the existing "Hållplatser närmare mottagningen" fold, say which parts of town each nearby stop's city bus comes from (about six area names in total, tied to a stop and a line).

## Sources and method
- **Sörmlandstrafiken journey planner**: the JSON API behind the sormlandstrafiken.se planner. `GET /api/travelplannerapi/allstops` gives every stop with coordinates. `/points/?input=<name>` returns stop names (pointType 0 = stop, 1 = address). `/journeys?fromId=…&fromType=0&toId=…&toType=0&travelTime=1&when=2027-01-12T10:00` returns trips with their line and intermediate stops. All trips were sampled on **Tuesday 12 Jan 2027** (an ordinary weekday in the timetable valid from 13 Dec 2026), 05:00–22:00.
- **Google Maps walking directions**, opened in headless Chromium (Swedish locale). Two runs: one to the Business Profile pin (58.7539233, 17.0129832) and one with PR #3's own `directionsUrl` links.
- **SCB** (api.scb.se) for populations: tätorter 2025 (`MI0810A/LandarealTatortN`), and RegSO 2025 areas inside Nyköping municipality (`BE0101Y/FolkmDesoAldKon`, both sexes, all ages, year 2025).
- **Google autocomplete** (`google.com/complete/search`, hl=sv, gl=se) as a free demand signal. Google's own results page answered the headless browser with a CAPTCHA, so no SERPs were read.
- **DataForSEO: not run, $0 spent.** The keys are not in this session's environment, and api.dataforseo.com is not on its network allowlist. See "What DataForSEO would add" below.

## 1. Verification table

Walking times say "Google" when they come from Google Maps walking directions. "Planner" means Sörmlandstrafiken trip data.

### Nyköping (Östra Storgatan 2)
| # | Claim on PR #3 | Source checked | Verdict | Fix |
|---|---|---|---|---|
| 1 | Stadshuset: 5 min, 350 m | Google (PR link and pin): 5 min, 350 m | Correct | – |
| 2 | Stadshuset step 1: "Gå till hörnet vid Hospitalsgatan och följ den norrut förbi Stora torget" | Google steps: "Sväng vänster till **Behmbrogatan** 110 m, sväng höger till Västra Storgatan". The drawn map (OSM) follows the same street. Hospitalsgatan only starts at Stora torget's north corner | **Wrong street** | "Gå till Behmbrogatan och följ den norrut förbi Stora torget." |
| 3 | Stadshuset: "Stadsbuss från busstationen" (code note: city line 3) | Planner: line 3 (towards Brandholmen) leaves the bus terminal every 30 min and reaches Stadshuset in 3 min, via Västra Kvarngatan | Correct | – |
| 4 | Gripsholmsparken: 5 min, 400 m | Google with the PR link: 5 min, 400 m (to the pin: 350 m) | Correct | – |
| 5 | Gripsholmsparken: "Stadsbuss från centralstationen" (line 1) | Planner: line 1 (towards Bryngelstorp), Centralstation → Bussterminal → Fruängsgatan → Västra Trädgårdsgatan → Stockholmsvägen → Gripsholmsparken, 11 min | Correct | – |
| 6 | Gripsholmsparken: "regionbussar, t.ex. från Gnesta" | Planner: from Gnesta, line 525 (~5 a day) and one line 759 run stop there. The other ~12 line 759 runs take the motorway via Nyköpings lasarett and Centralstation to the bus terminal | Partly right | "… och vissa regionbussar från Gnesta" |
| 7 | Stockholmsvägen: 7 min, 500 m | Google: 7 min, 500 m | Correct | – |
| 8 | Stockholmsvägen steps (Skjutsaregatan → Östra Storgatan) vs its Maps link | Google shows two equal routes. The link opens the first ("via Östra Rundgatan och S:t Annegatan"); the steps and drawn map follow the second ("via Skjutsaregatan och Östra Storgatan") | Steps right, link mismatched | Open the Skjutsaregatan alternative in the link, as the station link does with `!5i1`, and check it by hand; or leave it, since both take 7 min |
| 9 | Stockholmsvägen: "Stadsbussar och regionbussar, t.ex. från Gnesta och Trosa" (code: 1, 2 + regional) | Planner: city lines 1 and 2; regional 525 (Gnesta), 710 (Trosa, Vagnhärad, Tystberga, ~10 a day), plus 510, 554, 656 | Correct ("t.ex." keeps it true) | – |
| 10 | Transit card: "Bussarna från bland annat Gnesta och Trosa stannar vid Stockholmsvägen innan de kommer till busstationen" | Planner, all direct runs that weekday: Gnesta, 525 ×~5 and 759 ×1 stop there, 759 ×~12 don't. Trosa, 710 ×~10 stop there, 805 ×~6 don't (motorway) | **Overclaims** ("the buses") | "Vissa bussar från Gnesta och Trosa stannar vid Stockholmsvägen innan de kommer till busstationen, så där kan du kliva av närmare. Reseplaneraren visar om din buss gör det." |
| 11 | Busstation: 13 min, 950 m | Google: 13 min, 950 m | Correct | – |
| 12 | Busstation: "Regionbussar, t.ex. från Oxelösund" | Planner: line 715 (both variants), ~45 direct runs a day, 25–38 min | Correct | – |
| 13 | The name "Nyköpings busstation" | Google calls it "Nyköping busstation". Sörmlandstrafiken calls it "**Nyköping Bussterminal**", and line 3 signs read "mot Bussterminalen" | Unclear (both are used) | Optional: "Från Nyköpings busstation (Bussterminalen)" |
| 14 | Centralstation: 19 min, 1,4 km via Brunnsgatan | Google with the PR link (`!5i1`): 19 min, 1,4 km via Södra Bangårdsgatan, Brunnsgatan and Västra Storgatan. Google's default is 18 min, 1,3 km via Hospitalsgatan | Correct (Simon checked) | – |
| 15 | Centralstation: "Du kan också ta stadsbussen vidare till Gripsholmsparken" | Planner: line 1 runs direct, 11 min (see 5) | Correct | – |
| 16 | Code note: "Östra Kvarngatan" and "Källbrinken" are no longer stops | Planner `points`: both return only street addresses (pointType 1), no stop. They are not in `allstops` either | Correct | – |
| 17 | Missing stops? | `allstops` within 700 m of the clinic, by straight line: Stadshuset 277 m, **Folkungabron** 306 m (line 3), Stockholmsvägen 356 m, Gripsholmsparken 376 m, **Västra Trädgårdsgatan** 427 m (lines 1, 2 and many regional lines), Västra Kvarngatan 463 m. On foot, Folkungabron is 8 min, 550 m (across the river), and Västra Trädgårdsgatan is 8 min, 600 m | Leaving them out is right | – |

### Gnesta (Dalgatan 20) and Oxelösund (Föreningsgatan 30)
| # | Claim on PR #3 | Source checked | Verdict | Fix |
|---|---|---|---|---|
| 18 | Gnesta station → clinic: "cirka 1 km, ungefär 15 minuters promenad" | Google: 13 min, 850 m via Tingshusgatan and Dalgatan | Close enough | Optional: "knappt 1 km, cirka 13 minuters promenad" |
| 19 | Gnesta: Mälartåg | Planner: regular trains stop at Gnesta station. Mälartåg's own timetable was not checked | Probably correct | – |
| 20 | Gnesta: "pendeltåg från Stockholm med byte i Södertälje hamn" | The Sörmlandstrafiken planner has no SL commuter trains, and sl.se was not reachable. Public listings (Transit app, Wikipedia) put SL line 48 on Södertälje centrum–Gnesta | Unclear | Check once in the SL app: which station is the easiest change from Stockholm C to line 48 |
| 21 | Gnesta: no bus stop named | `allstops`: **Frejaskolan** stop is 228 m away by straight line; Google says 4 min, 350 m via Frejavägen and Dalgatan. Served by line 525 (to and from Nyköping) and local lines 543 and 589 | Missing, and useful | Add to the Gnesta transit card: "Närmaste busshållplats är Frejaskolan, cirka 4 minuters promenad." |
| 22 | Oxelösund: Trädgårdsgatan "cirka 100 meter bort, med bussar till och från Nyköping" | Google: 2 min, 93 m. Planner: line 715 stops there in both directions, ~45 direct runs a day to Nyköping Bussterminal, 25–38 min | Correct | – |
| 23 | Oxelösund: Esplanaden "cirka 250 meter bort" | Google: 3 min, 230 m | Correct | – |

## 2. Residential areas

### Population (SCB, 2025)
**Nyköping municipality, RegSO areas** (all 20; the first 13 are listed). RegSO boundaries follow statistics, not what people call their area.

| RegSO area | People | Nearest clinic stop and line (planner, weekday) | Ride + walk to the door |
|---|---|---|---|
| Arnö | 5 023 | Line 2 → Stockholmsvägen | ~12–20 min ride + 7 min walk |
| Brandkärr | 4 828 | Line 2 → Stockholmsvägen | ~6 min + 7 |
| Östra Villastaden–Isaksdal–Ekensberg | 4 793 | Walking distance (Isaksdal stop ~1 km). Line 2 from Isaksdal, 2 min. Ekensberg needs a change (line 4 + 2) | Walking |
| Brandholmen–Rosenkälla | 4 662 | Brandholmen: line 3 → Stadshuset, 7 min. Rosenkälla: line 1 → Gripsholmsparken, 4 min | ~10–12 min door to door |
| Nyköping öster–Fågelbo | 4 630 | Central east side; mostly walking | Walking |
| Bergshammar–Tuna (Svalsta) | 4 070 | Line 563 to the bus terminal (~19 min), then line 3 or walk | ~30 min |
| Nyköping väster–Spelhagen | 3 265 | Walking distance (Spelhagsvägen is 1,2 km by straight line; line 2 goes the long way round) | Walking |
| Oppeby | 3 105 | Line 1 → Gripsholmsparken (from Oppeby torg) | ~19 min + 5 |
| Stigtomta (incl. surroundings) | 3 005 | Line 760 or 765 to the bus terminal (~20 min), then walk or change | ~35 min |
| Harg–Oxbacken | 2 725 | Line 1 → Gripsholmsparken (Harg terminus is Spindelplan) | ~25 min + 5 |
| Lunda–Kila | 2 450 | Rural, no direct line | – |
| Tystberga–Lästringe | 2 340 | Line 710 or 510 → Stockholmsvägen | ~20 min + 7 |
| Bryngelstorp–Tjuvholmen | 2 315 | Line 1 → Gripsholmsparken | ~10 min + 5 |

**Nearby towns** (tätorter 2025): Oxelösund 11 574, Trosa 7 696, Gnesta 6 383 (own clinic), Vagnhärad 4 050. Inside the municipality: Nyköping town 40 089, Stigtomta 1 916, Svalsta 1 175, Tystberga 943.
- Oxelösund → line 715 to the bus terminal (~30 min), then walk 13 min or take line 3 to Stadshuset. It has its own clinic.
- Trosa → line 710 → Stockholmsvägen, ~71 min. Line 805 goes to the bus terminal faster (~60 min) but skips the centre stops.
- Vagnhärad → line 710 → Stockholmsvägen, ~56 min.

### Search demand
- **DataForSEO:** not run (see Sources).
- **Earlier research** (`keyword-opportunities-2026-12.md`): every symptom + town query had zero volume. "massage trosa" 170 and "massage vagnhärad" 50 are the only real demand outside the three clinic towns, and those towns have no clinic (doorway risk, no map pack).
- **Search Console** (the only stored export, `plans/gsc-data/gsc-keywords-2026-07-30.json`, 155 queries): no query names any area.
- **Google autocomplete**, "massage <area>" and "akupunktur <area>" for 18 areas:
  - "akupunktur <area>": nothing for any Nyköping area.
  - "massage <area>": suggestions for only **Oppeby** ("massage oppeby", "massage oppeby nyköping"), **Stigtomta** and **Tystberga**. Each likely reflects a local business or a handful of searches, not demand we could win.
  - Trosa and Vagnhärad get several suggestions, as expected.
- **Conclusion:** too little demand to measure, and nothing suggests an area query that a clinic in central Nyköping could rank for.

### Weighing it
- **SEO, local ranking:** low. Who sees the clinic for "massage" or "massage nära mig" in Arnö depends mainly on distance from the searcher, the Business Profile's category and reviews. Naming Arnö on the page barely moves that. Reviews are still the big lever (see `keyword-opportunities-2026-12.md`).
- **SEO, AI answers:** small. A line like "stadsbuss 2 från Arnö stannar vid Stockholmsvägen, 7 minuter från mottagningen" is a concrete fact an assistant can quote for "how do I get to Medidraken from Arnö", but that question is rare.
- **UX:** some value for newcomers, little for locals. Locals know Stora torget and mostly drive (the parking card matters more). Someone new in Arnö or Oppeby gains from knowing which city bus to take and where to get off. The planner link already covers everything else.
- **Risk:** real if done as a list. Google's spam policy names "blocks of text that list cities and regions that a web page is trying to rank for" as keyword stuffing. A fold titled "Hitta hit från ditt område" with ten area names reads like that, folded or not. Tied to a stop and a line, five or six names read as directions.
- **Upkeep:** line numbers change. The city lines 1, 2 and 3 are stable (the municipality's 2019 bus study already has the same three). Regional numbers change more often, and PR #3 rightly leaves them out.

## 3. Recommendation

**No separate area block.** Put the areas into the `servedBy` text of the three nearby stops in `locations.ts`. They already render inside the "Hållplatser närmare mottagningen" fold, so nothing new appears on the page.
- **Areas:** about six, chosen by population and a direct line: Arnö and Brandkärr (line 2); Oppeby, Harg and Bryngelstorp (line 1); Brandholmen (line 3).
- **Left out:**
  - Isaksdal, Väster and Östra Villastaden: walking distance.
  - Svalsta and Stigtomta: they need a change, so name the bus terminal instead.
  - Trosa and Vagnhärad: no clinic, and the doorway risk applies. Line 710 can still be named as a "regionbuss från Trosa" where it already is.
- **Placement:** unchanged. The fold sits under "Promenadvägar från tåg och buss" in the "Hitta hit" section of the Nyköping hub and of each Nyköping service page that shows `LocationInfo`.
- **Markup:** plain text inside the existing `<details>` element. It is in the HTML, so Google and AI crawlers read it while it is folded. Add no schema for the areas (no `areaServed` list) and no headings or links named after areas.
- **Line numbers:** name the city lines ("stadsbuss 1"); keep regional ones out. This changes the current rule in `locations.ts` ("No line numbers: they change") for city lines only. Simon's call; it is easy to undo (edit three strings).

### Example copy (servedBy lines, Swedish)
With city line numbers (recommended):
- **Gripsholmsparken (5 min):** "Stadsbuss 1 från centralstationen, Oppeby, Harg och Bryngelstorp, och vissa regionbussar från Gnesta."
- **Stockholmsvägen (7 min):** "Stadsbuss 1 och 2, bland annat från Arnö, Brandkärr och Oppeby, och regionbussar från Trosa och Tystberga."
- **Stadshuset (5 min):** "Stadsbuss 3 från busstationen och Brandholmen."

Without line numbers (if Simon keeps the current rule):
- **Gripsholmsparken:** "Stadsbussen från centralstationen, Oppeby, Harg och Bryngelstorp, och vissa regionbussar från Gnesta."
- **Stockholmsvägen:** "Stadsbussar från bland annat Arnö, Brandkärr och Oppeby, och regionbussar från Trosa och Tystberga."
- **Stadshuset:** "Stadsbussen från busstationen och Brandholmen."

Corrected transit card line (fix 10):
> Vissa bussar från Gnesta och Trosa stannar vid Stockholmsvägen innan de kommer till busstationen, så där kan du kliva av närmare. Reseplaneraren visar om din buss gör det.

Gnesta (fix 21):
> Närmaste busshållplats är Frejaskolan, cirka 4 minuters promenad.

## What DataForSEO would add, and what it needs
**Not needed for the decision above.** Autocomplete and the earlier research already point to near-zero demand. Run it only if Simon wants numbers.
- **Access:** `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` set as environment variables in the cloud environment (or a local run), and `api.dataforseo.com` added to that environment's allowed hosts.
- **Queries:** one Google Ads search-volume call (Sweden, sv) for "massage <area>" and "akupunktur <area>", for: Arnö, Brandkärr, Isaksdal, Ekensberg, Brandholmen, Rosenkälla, Fågelbo, Oppeby, Harg, Bryngelstorp, Stenkulla, Påljungshage, Stigtomta, Svalsta, Tystberga, Jönåker. Add "arnö nyköping", "oppeby nyköping", "brandkärr nyköping" and "stigtomta nyköping".
- **SERPs:** organic SERPs (`runLive`, organic, depth 10) for "massage oppeby", "massage stigtomta" and "massage tystberga".
- **Estimated cost:** about $0.10.
