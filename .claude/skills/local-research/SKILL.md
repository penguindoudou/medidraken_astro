---
name: local-research
description: Medidraken-specific research for local SEO decisions — what Google.se shows for a query (organic top 10 and the map pack), competitor inventory, ratings and reviews in Nyköping, Gnesta and Oxelösund, and our own rankings. Use together with the global web-research skill whenever a local-SEO task needs outside data (see plans/seo/local-seo-plan.md).
---

# Local research for Medidraken

General tool choice (Parallel, WebSearch, Jina, curl) is in the global `web-research` skill. This file adds what's specific to us. Evidence: `plans/tooling/web-research-tests.md` (2026-11-29).

## Which source for which question

| Question | Source |
|---|---|
| Where do **we** rank, for what, on which page | **GSC first**: `scripts/gsc/*` and `plans/gsc-data/`. Real searchers' positions, averaged over locations |
| Who outranks us on Google.se right now | **Claude in Chrome** (below), only when the user is present |
| Who the local competitors are (inventory) | Parallel `places.search` vertical + `parallel.py search` |
| Competitor ratings, review counts, review texts | bokadirekt: **curl + python** on the page's JSON-LD (`aggregateRating`, `review` with `reviewBody`, `datePublished`). Google ratings: Chrome |
| A competitor page's SEO setup (title, H1, meta, schema) | curl. If it's bot-protected: Jina with `X-Return-Format: html` |
| A true **Nyköping** searcher's view, or tracking over time | Not possible yet: needs DataForSEO with `location_name` (deferred, see `plans/seo/local-seo-plan.md` → Backlog) |

## Google.se through the user's Chrome

Headless tools can't do this: Google blocks curl and gives agent-browser a captcha. The Claude in Chrome extension drives the user's own Chrome, so ask the user to have Chrome open with the extension connected (check with `list_connected_browsers`).

**Location caveat:** Google places the user's Chrome in **Gnesta** (home location and IP), and a `uule=` override is ignored. So:
- Queries **with** a town name ("massage nyköping") are reliable. Personalisation barely changed them (same pack, same 10 URLs, two small swaps).
- Queries **without** a town name show Gnesta's results. Don't treat them as Nyköping's.
- The map pack depends on the searcher's distance. Our Nyköping clinic can be missing from the pack seen from Gnesta and still show for people in Nyköping. GSC position is the better signal for that.

**Steps:**
1. Open a new tab with `https://www.google.se/search?q=<query>&hl=sv&gl=se&pws=0`.
2. Organic top 10 with `javascript_tool` (about 300 tokens). Return host + path only, because output that contains query strings is blocked by the extension:
   ```js
   [...document.querySelectorAll('#search a h3')].map(h => { const a = h.closest('a'); const u = new URL(a.href); return u.hostname + u.pathname; }).slice(0, 10)
   ```
3. Map pack: take `document.body.innerText`, slice from "Företag" and keep about 1,500 characters. Google's CSS classes for the pack are obfuscated and change. `get_page_text` also works (~2k tokens). Never use `read_page` on the full tree (~13k tokens).
4. Note the footer location line ("Gnesta – utifrån …") with the results.
5. Close the tab.

## Rules
- **Name the rating source.** Google and bokadirekt counts differ a lot. For example, Nyköpings Massage had 10 Google reviews and 808 on bokadirekt.
- Date every SERP snapshot and write it into `plans/seo/` (the baseline or plan file) when it informs a decision. Don't leave it only in chat.
- Location priority is Nyköping > Gnesta > Oxelösund (see the plan).
