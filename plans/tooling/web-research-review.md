# Web research tooling review (search + fetch)

2026-11-29. Scope: how we search and fetch information online to make decisions (SEO, competitors, local facts, tool and vendor research). Browser interaction and site testing are covered separately in `browser-testing-review.md`.

## What we have today

| Tool | How it's reached | Notes |
|---|---|---|
| WebSearch | built-in (deferred, load via ToolSearch) | **US-only index.** Returns a summary plus links. |
| web-fetch subagent | `Agent(subagent_type: "web-fetch")` | No direct WebFetch tool in this app. Runs server-side, so it gets past bot walls. Only the answer enters main context. |
| curl / wget | Bash | Fast and free, but blocked by WAFs and by every search engine. |
| agent-browser | Bash CLI | Headless Chromium on 3.8 GB WSL RAM (memory guard hook). |
| Claude in Chrome | MCP, the user's real Chrome | Real, logged-in Google. Only when the user wants to watch. |
| GSC scripts | `scripts/gsc/*` | Our own query/position data. The best source for our own rankings. |
| MCP connectors | none connected | Registry has search/scrape options (below). |

Past sessions mostly used WebSearch, the web-fetch subagent and curl (OSM/Overpass APIs, share.google redirects).

## Test results (query "massage nyköping", competitor page kroppsverkstan.se)

| Method | Result |
|---|---|
| WebSearch | Worked but was directory-heavy (bokadirekt, reco, eniro, job ads), with UK and Stockholm noise. It can't show what Google.se shows. |
| curl Google (`gl=se`) | JS-only shell page, no results |
| curl DuckDuckGo html / Mojeek | 202 anomaly page / captcha |
| curl Bing (`cc=se`) | Results came back but ignored "Nyköping" (generic Swedish massage pages, Wikipedia) |
| agent-browser on google.com | Redirected to `/sorry` (captcha) within 5 s |
| curl competitor page | **HTTP 454** (bot challenge) |
| web-fetch subagent, same page | Worked: 13 s, ~10k subagent tokens, ~400-token answer in main context |
| Jina Reader `curl r.jina.ai/<url>` | Worked: 3.3 s, 3.3 KB of clean markdown, free, no key |
| **Parallel Search MCP** `web_search` | 1.3 s, two Swedish queries in one call, all results local to Nyköping (bokadirekt, varden.se, limbra, Maps place link). ~58 KB raw. |
| **Parallel** `web_fetch` (3 URLs, with objective) | 1.6 s, got past the 454, ~26 KB of focused excerpts plus publish dates |

**Main finding:** nothing we have can see **Google.se organic results or the local pack** headlessly, and that is the main input for local SEO decisions. GSC tells us our own positions but not who outranks us.

## Recommendations, in priority order

1. **Connect Parallel Search** (claude.ai connector, free, no key, `mcp.parallel.ai/mcp`). It's better than WebSearch for Swedish and local queries, handles several queries per call, and fetches up to 20 URLs per call with an objective. It suits competitor sweeps well. Costs nothing, so there's little risk.
2. **Real Google.se SERP / local pack**, two tiers:
   - Ad hoc: Claude in Chrome on the user's Chrome (with `&hl=sv&gl=se&pws=0`). It's free and shows what a local user sees, but needs the user present.
   - Repeatable: **DataForSEO** pay-as-you-go (no subscription, $50 minimum deposit, about $0.0006 per organic SERP in the standard queue; Maps and Local Finder are billed separately, so check current prices). A small `scripts/serp/` tracker for the queries in `plans/gsc-tracked.json` would record who holds positions 1–10 and the local pack, next to the GSC data. A few dollars a year at our volume.
   - Skip: Serper (pricing unclear, credits expire), Brave API (no local pack, free tier now $5 credit), Ahrefs and Botify MCP (expensive, built for scale we don't have).
3. **Fetch ladder:** try curl first, use `r.jina.ai/<url>` when curl hits a block (454/403/challenge), and use Parallel `web_fetch` for batches. The web-fetch subagent fits when you want an answer, not the page.
4. **Project skill `web-research`** that writes this ladder down so every session picks the right tool without re-testing:
   - General, English, docs, vendor pricing: WebSearch (standard, extended when results are thin)
   - Swedish/local discovery, competitor batches: Parallel
   - "What does Google.se show": Chrome ad hoc, or the DataForSEO script
   - Our own rankings: GSC scripts first
   - Single page, one question: web-fetch subagent. Raw page: curl, then Jina.
   - Always cite sources and dates, and note when results came from the US-only index.
5. Small extras (optional): Google Places API (free monthly credit) for competitor rating and review counts. `jq` isn't installed, but python covers it.

## Not recommended now
Firecrawl (paid, overlaps with Parallel), TinyFish (cloud browser agent, overkill), more search-engine scraping via curl (blocked everywhere).

## Sources
- [Parallel: free web search MCP](https://parallel.ai/blog/free-web-search-mcp), [Parallel MCP 2.0](https://parallel.ai/blog/parallel-mcp-2.md), [claude.com connector](https://claude.com/connectors/parallel-search)
- [DataForSEO SERP API pricing](https://dataforseo.com/apis/serp-api/pricing), [Local Finder pricing](https://dataforseo.com/pricing/serp/google-local-finder-serp-api), [cost explained](https://dataforseo.com/help-center/serp-api-cost-explained)
- [Brave Search API plans](https://api-dashboard.search.brave.com/documentation/pricing), [2026 pricing change](https://agentdeals.dev/vendor/brave-search-api)
- [Serper pricing explained](https://apiserpent.com/blog/serper-pricing-credits-explained)
