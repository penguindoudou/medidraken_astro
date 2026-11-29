# Web research tools: hands-on comparison

2026-11-29. Follows `web-research-review.md`. That review is in the main checkout and is untracked there. This file is the input for a future `web-research` skill. Nothing was installed and no settings were changed.

**How we measured.**
- Parallel and curl/Jina times come from a wall clock in Bash.
- WebSearch can't be timed precisely from inside a turn. Both modes returned within one tool round trip, which is a few seconds. One extended run, bracketed with timestamps, took ≤9 s, and about 4–8 s of that was model overhead.
- Token counts assume about 4 characters per token, applied to the output text that would enter context.
- Subagent figures are the harness-reported `subagent_tokens` and `duration_ms`. Only the subagent's report (~300–500 tokens) enters main context.

## 1. Search: Parallel `web_search` vs WebSearch standard vs extended

Parallel was called over plain HTTP JSON-RPC at `mcp.parallel.ai/mcp`, anonymously. The legacy `search.parallel.ai/mcp` endpoint gave **identical results** on the same query, so it uses the same backend.

**Fixed costs per call:**

| | Parallel web_search | WebSearch standard | WebSearch extended |
|---|---|---|---|
| Latency | **0.9–1.2 s** (measured, 9 queries) | a few s | a few s (slower per docs; ≤9 s observed) |
| Output size | **always ~28k chars ≈ 7k tokens**: 10 results, excerpts capped at ~25k chars per call | ~2–3.5k chars ≈ 600–900 tokens (link list + summary) | ~2.5–3.5k chars ≈ 700–900 tokens |
| Output type | **Verbatim excerpts** from the pages, plus URL, title, publish_date | **Model-written summary**: paraphrased and sometimes garbled ("The 4-2 span is from a preview docs page") | Model-written summary |
| Index | Own index, worldwide, handles Swedish well | US-only | US-only, fresher and deeper |

**Per query.** ✓ means correct. "Official #n" is the rank of the official source.

| # | Query (type) | Parallel | WS standard | WS extended |
|---|---|---|---|---|
| 1 | Astro `trailingSlash` default (docs) | ✓ official en docs **#1**; excerpt has `Type … Default: 'ignore'`. #2–5 are v4/v5/v6/raw-GitHub mirrors (noise) | ✓ answer, but the first 6 links are ar/zh-tw/ja/pl/es/pt-br mirrors; the English page is #15 | ✓ official #2 (after the Astro 5.2 blog). Adds a useful link on trailingSlash not working on Cloudflare Pages |
| 2 | Cloudflare `_redirects` limits (docs) | ✓ official **#1**; 2,000 static / 100 dynamic / 2,100 total, verbatim | ✓ answer; links include preview subdomains and odd `:8443`/`:2087` ports | ✓ answer; the GitHub source is #1 and the official page #5 |
| 3 | Google LocalBusiness required properties (Search Central) | ✓ official `developers.google.com/search/docs/appearance/structured-data/local-business` **#1**, with the required-properties table | ✗ only old or foreign-language Google URLs (`?hl=cs`, `/webmasters/…`). It said it "could not confirm" the list | ✗ **no Google page at all**; answer came from third-party SEO blogs (name + address) |
| 4 | DataForSEO Maps SERP price (vendor/pricing) | ✓ official pricing page **#1**: $0.0006 standard, $0.0012 priority, $0.002 live | ✓ official #1, same figures, plus the $50 minimum and $1 free credit | ✓ official #1, same figures |
| 5 | Massage for chronic neck pain (English research) | ✓ JBMT 2024 update #1, Cochrane 2024 #2, NCCIH | ✓ PubMed 2007 #1, includes Cochrane 2024; good synthesis | ✓ Semantic Scholar #1, Cochrane #8, JAMA 2024 overview; best synthesis |
| 6 | 1177 nacksmärta (Swedish, non-local) | ✓ national 1177 "Ont i nacke och axlar" **#1**, but 7 of 10 results are regional copies of 1177 | ~ all 1177, mostly regional copies; the national page is #7 | ~ regional (Skåne) #1, national Nackspärr #2, then commercial sites; the summary was written in Swedish |
| 7 | "massage nyköping" (Swedish, local) | ✓ **10/10 local**: 5 bokadirekt place pages, clinic sites, a Maps place link | ✗ noisy: job ads, Stockholm, a UK (Banstead) Fresha page, Oxelösund | ✓ 9/9 local business sites; the best match to real Google (see below) |
| 8 | Google core update Nov 2026 (very recent news) | ✓ "rollout complete Nov 24" **#1**, dated results, and the **Dec 2026 core update announcement** (24 Nov) | ✗ **stale**: said it couldn't confirm the rollout had finished (mid-November sources) | ✓ complete Nov 24 (13 d 20 h), Dec update announced |

**Local accuracy against real Google.se.** These are URL overlaps with the real organic top 10 for "massage nyköping" from test 3:
- Parallel: 3 of 10 (solhojden, limbra, bokadirekt/nykopings-massage).
- WS extended: about 5 of 10 (bokadirekt hub, nypan, deerone, namastedintid, timecenter).
- WS standard: 1 of 10.

**No search tool reproduces Google's order or the local pack.**

**Extra Parallel tools on the new endpoint** (`mcp.parallel.ai/mcp`; not on the legacy one):
- `find_verticals` + `search_vertical`. The **`places.search` vertical is free anonymously** (`cost_usd: 0.0`, fast and advanced gave the same results). It took 1.2–1.8 s and returned ~5k tokens. For "massage" in "Nyköping, Sweden" it listed 20 businesses with address, phone, coordinates, opening hours, website and a rating *bucket* ("excellent", "great"). It gives **no numeric rating or review count**, and the order is not Google's. **Medidraken was not in the list.** Other verticals (PubMed, ClinicalTrials, NPI, CMS, bioRxiv, ChEMBL) aren't relevant to us.
- `web_decisions`: probability, choice and score answers with citations. Only call it when asked by name.
- `image_search`: fast mode is free.
- `web_research`: only with sign-in or API key.

## 2. Fetch: Parallel `web_fetch` vs Jina Reader vs web-fetch subagent vs curl

Pages tested:
- **docs**: Cloudflare redirects
- **JS**: bokadirekt place page (Martin Medicinsk Massageterapeut)
- **PDF**: arXiv 1706.03762
- **PDF behind a bot wall**: Cochrane abstract PDF
- **bot**: kroppsverkstan.se/smarta-i-nacken-2/
- **long**: Astro configuration reference (690 KB); the one fact needed is the `build.inlineStylesheets` default

| Page | curl (desktop UA) | Jina `r.jina.ai/<url>` | Parallel web_fetch (excerpt, with objective) | Parallel `full_content: true` | web-fetch subagent |
|---|---|---|---|---|---|
| docs | ✓ 0.4 s, 210 KB HTML. **`…/index.md` gives clean markdown in 0.25 s (9 KB)** | ✓ 1.2 s, 60 KB md | ✓ 0.95 s, 1.4k chars, exact limits | ✓ 0.45 s, 9.3k chars | not run |
| JS (bokadirekt) | ✓ 1.0 s, 300 KB. Server-rendered: `aggregateRating` 4.8 / 1557 and **review JSON-LD with `reviewBody` + `datePublished`** | ✓ 6.7 s, 45 KB; rating, prices, 1 review snippet | ✓ 0.9 s, 4.1k chars; rating, star breakdown, all prices. **No review texts** | ✓ 0.4 s, 4.2k chars; same, no reviews | ✓ 10 s, 22k sub-tokens; rating and price correct ("4.81557" run together). **No reviews** |
| PDF (arXiv) | 1.3 s, 2.2 MB binary. **No pdftotext/mutool installed**, so not usable directly | ✓ 0.5 s, 41 KB md; "N = 6" found | ✓ 1.0 s, 7.2k chars; "N = 6" sentence verbatim | not run | ✗ **failed**: 13 s, 35k sub-tokens, got raw binary, no answer (PDF saved locally) |
| PDF behind a bot wall (Cochrane) | ✗ **403** Cloudflare "Just a moment…" | ✓ 1.6 s, 14 KB, full 4-page abstract | ✓ 0.95 s, 5.6k chars, conclusion verbatim | not run | not run |
| bot (kroppsverkstan) | ✗ **454** "Checking your browser…" | ✓ 0.8 s, 3.4 KB md. **With `X-Return-Format: html`: 0.9 s, 113 KB rendered HTML incl. meta description, canonical, 2 JSON-LD blocks** | ✓ 0.9 s, 4.1k chars (from cache: publish_date 2024-11-18) | ✓ **12.4 s** (live fetch through the wall), 8.5k chars | ✓ 9.9 s, 9.5k sub-tokens; content OK. **States that meta description, canonical and JSON-LD aren't visible** |
| long (Astro, one fact) | ✓ 0.6 s, 690 KB; grep or python finds `Default: auto` instantly at 0 context cost | ✓ **16 s**, 89 KB md (3,021 lines) | ✓ **1.0 s, 15k chars ≈ 4k tokens**, has the `Default: auto` line verbatim. Cache-only (`allow_live_fetch: false`): 0.75 s, same | ⚠ 0.7 s but **96k chars ≈ 31k tokens**, too big for context | ✓ 20 s, 40k sub-tokens, 2 reads with offset, correct and verbatim |

**Parallel web_fetch details**
- **Full content:** yes. `full_content: true` returns the whole page as markdown, either cached or live. Excerpt mode (the default) is usually enough and much smaller.
- **Meta tags:** **dropped.** On medidraken.com, full_content had no meta description, canonical, og: tags or JSON-LD. Plain Jina markdown drops them too. Only curl, or **Jina with `X-Return-Format: html`**, keeps them. Jina's HTML is the rendered DOM, not the origin's bytes, and has no origin status code, headers or redirect chain.
- **Freshness:** results carry `acquired_at` and `publish_date`. Excerpt mode may serve the cached copy (the CF doc was acquired 2026-11-28). Pass `allow_live_fetch: true` (the default) and check `acquired_at` when freshness matters.
- **Citations:** result-level URLs are exact. Inside excerpts, link targets lose `https://` (e.g. `searchengineland.com/library/seo`), so cite the result URL, not inline links.

**Rate limits and free tier**

| | Anonymous (observed) | Documented |
|---|---|---|
| Parallel MCP | ~50 calls this session, including **20 concurrent searches in 2.2 s wall**, with no throttling and no rate-limit headers | No key: `web_search`, `web_fetch`, `web_decisions` and fast-mode `image_search` free at "variable limits, enough for personal use". Anonymous search runs in fast mode. **OAuth sign-in** (`mcp.parallel.ai/mcp?login`) or an API key adds `web_research`, advanced `image_search` and higher limits. Keyed calls are billed at API rates and report cost in `_meta["parallel/usage"]`. **Build plan:** $5 free monthly credit with a card on file (up to ~5,000 requests), 600/min for Search and Extract |
| Jina Reader | Response headers: **`x-ratelimit-limit: 20;w=60`** (20 requests/min) | s.jina.ai search needs a key (401, earlier test) |

**Connector vs HTTP.** It's the same server with the same tools, so connecting it as a claude.ai connector would change only how output reaches the model, not results. Through a connector every search puts the full ~7k tokens into context. Through Bash + a small python wrapper, the output can be saved to a file and trimmed: top-N titles and URLs, or a grep for the fact. **For batch sweeps the HTTP route is more token-efficient**, and the connector is mainly a convenience. Not testing it as a connector therefore wouldn't change the results.

## 3. Real Google.se via Claude in Chrome

Setup:
- The user's own Chrome on Windows, **logged into a Google account**.
- Queries: `https://www.google.se/search?q=massage+nyk%C3%B6ping&hl=sv&gl=se`, with and without `&pws=0`.
- Afterwards: "massage" without a city, then a `uule=` location override.
- The tab was closed afterwards.

| Variant | Location Google used (footer) | Local pack (top 3) | Organic top 10 (in order) |
|---|---|---|---|
| default (personalised) | "Resultaten är anpassade", **Gnesta – utifrån dina platser (hem)** | LUX Massage 4.7 (14) · Kroppsverkstan 5.0 (35, *Kiropraktor*) · Nyköpings Massage 4.4 (10) | bokadirekt.se/massage/nykoping · solhojden.net · nypan.se · **limbra.se** · bokadirekt/nykopings-massage · deerone.se · namastedintid.se · bokadirekt (page 7) · timecenter.se/spa · nykopingsguiden.se |
| `&pws=0` | "Resultaten är inte anpassade", **Gnesta – utifrån din IP-adress** | identical | same 10 URLs; limbra moves 4→6 and the last two swap |
| `q=massage&pws=0` (no city) | Gnesta (IP) | **All Gnesta**: Gnesta Thai Massage, Mighty Flow, Gnesta Hälsa. *Medidraken Hälsans Mottagning* appears in "Relaterade webbplatser" with category **"Tai Chi-skola"** | all Gnesta pages |
| `uule=` set to Nyköping | **ignored**: still Gnesta (IP) | — | identical to `pws=0` |

Both "massage nyköping" variants also showed 4 ads at the top and 2 at the bottom, an AI overview, and a 12-place "Relaterade webbplatser" carousel. **Medidraken is not in the organic top 10 or the top-3 pack for "massage nyköping".**

**What we learned**
- **Reliability.** `get_page_text` reads the local pack reliably: name, rating, review count, category, address, open status. Organic results show only as breadcrumbs (`https://www.bokadirekt.se › massage › nykoping`), not full URLs. A `javascript_tool` snippet with `#search a h3` → `closest('a')` → `hostname + pathname` gives a clean 10/10 organic list without ads. Return host + path only: **output that contains query strings is blocked** by the extension's privacy filter. Google's obfuscated CSS classes for the local pack didn't match, so slice `innerText` after "Företag" instead.
- **Token cost.**

  | Method | Size |
  |---|---|
  | `get_page_text` | 6–7.7k chars ≈ **1.6–2k tokens** |
  | `read_page`, full tree | 52.9k chars ≈ **13k tokens** (don't use) |
  | JS extraction | ≈ **200–400 tokens** (cheapest) |

  One navigate + extract batch takes a few seconds.
- **Personalisation.** For a query that names the city, personalisation barely matters: the same pack and the same 10 URLs, with two small order swaps. `pws=0` is still worth adding.
- **Location dependence.** This is strong, and it's the real limit. The browser's location is **Gnesta**, not Nyköping. Queries without a city reflect Gnesta, and `uule` doesn't override it. So the user's Chrome shows what a *Gnesta* searcher sees. Seeing what a searcher *in Nyköping* sees needs a location-targeted SERP API (DataForSEO `location_name`), or someone physically or VPN-located in Nyköping.
- **Rating sources differ.** Google's review counts (LUX 14, Nyköpings Massage 10) are much smaller than bokadirekt's (Martin 1557, Nyköpings Massage 806–809). Name the source when quoting ratings.

## 4. Other findings that affect tool choice

1. **WebSearch output is a model summary, not source text.** Never quote it as verbatim. Fetch the page for exact wording. Parallel excerpts are verbatim.
2. **WebSearch standard is stale for news from the last ~2 weeks.** It missed the rollout completion that extended and Parallel both had.
3. **WebSearch, both modes, missed Google's own Search Central page** for LocalBusiness. For Google, Cloudflare and Astro docs, Parallel or a direct fetch of the known docs URL is more reliable.
4. **Mirror and duplicate noise.** Parallel returns versioned docs mirrors (v4/v5/v6, other languages), CF preview subdomains and regional 1177 copies. WebSearch standard returns other-language mirrors. Prefer the canonical domain or path, or add `site:` in Parallel queries (a bare domain is allowed).
5. **Docs sites with markdown endpoints:** `developers.cloudflare.com/<path>/index.md` and `developers.cloudflare.com/llms.txt` work with curl. `docs.astro.build/llms.txt` returned 404.
6. **Bokadirekt is server-rendered.** curl gets rating, review count and the **full review JSON-LD** (`reviewBody`, `datePublished`), which no other fetch tool returned. Use curl + python for competitor review data from bokadirekt.
7. **PDFs:** no local PDF text tool. Use Parallel web_fetch or Jina, not the subagent (it failed on a plain arXiv PDF).
8. **Bot walls:** both Cloudflare (403 challenge) and the 454 wall were passed by Parallel and Jina in under 2 s. The subagent passes too, but in about 10 s.
9. **Parallel `places.search`** is a free, structured competitor inventory: 20 places with hours and websites. It lacks numeric ratings and review counts, so it complements Google but doesn't replace it.

## Recommended rules (for the `web-research` skill)

**Search: which tool for which job**

| Job | First choice | Fallback / notes |
|---|---|---|
| Docs (Astro, Cloudflare, Google Search Central) | **Parallel web_search** (official page usually #1, verbatim excerpts) | Fetch the known docs URL directly: curl `…/index.md` for Cloudflare. WebSearch extended is the last resort. Don't rely on WebSearch for Search Central |
| Vendor facts and pricing | Parallel **or** WebSearch standard (both found the official page first) | Confirm the number on the vendor page with Parallel web_fetch. Note the date |
| English general research or synthesis | **WebSearch extended** (best synthesis) | Parallel for verbatim excerpts to quote |
| Swedish non-local (1177, Skatteverket, etc.) | **Parallel** | Prefer the national 1177 URL over regional copies |
| Swedish local discovery and competitors | **Parallel web_search**, plus `places.search` for an inventory | WebSearch extended is the second opinion and overlaps Google's organic results best. Never use WebSearch standard for local queries |
| News or events from the last ~2 weeks | **Parallel** (dated results) or **WebSearch extended** | Never WebSearch standard alone |
| "What does Google.se show" (pack + top 10) | **Claude in Chrome** when the user is present: `&hl=sv&gl=se&pws=0`, extract with JS (`#search a h3`, host + path only) and `innerText` after "Företag". Close the tab | Remember it shows **Gnesta's** view. For a true Nyköping view or repeat tracking, use DataForSEO with a location. Not possible headlessly (curl and agent-browser get blocked or captcha) |
| Our own rankings | GSC scripts | — |

**Fetch ladder**

| Job | Tool |
|---|---|
| Raw HTML, SEO tags, status codes, redirects, headers, localhost, APIs | **curl** (only curl shows origin status, headers and redirect chain) |
| SEO tags on a bot-protected page | **Jina with `-H 'X-Return-Format: html'`** (rendered DOM, so no origin status) |
| Readable page or one fact, any page incl. bot walls, JS and PDF | **Parallel web_fetch, excerpt mode with an objective** (~1 s, small output). Batch up to 20 URLs with one objective |
| Whole page as markdown | Parallel `full_content: true`, or Jina. On long pages, save to a file and grep rather than reading it into context (Astro: 31k tokens) |
| Competitor ratings and reviews on bokadirekt | curl + python on the JSON-LD (`aggregateRating`, `review`) |
| Fallback when Parallel errors or rate-limits | Jina (20 per minute anonymously), then the web-fetch subagent |
| A synthesised answer from 1–2 pages, verbatim not needed | web-fetch subagent (~10–20 s, 10–40k sub-tokens, ~400 tokens in main context). **Not for PDFs, not for meta tags** |

**General rules**
- Call Parallel over HTTP from Bash (`mcp.parallel.ai/mcp`, JSON-RPC `tools/call`) and save the JSON to the scratchpad. Print only what's needed, because a full search result is ~7k tokens. Keep one random `session_id` per session for `web_search`, `web_fetch` and `image_search`. `find_verticals` and `search_vertical` reject `session_id`.
- Always cite result URLs (not inline excerpt links) with `publish_date` or `acquired_at`. Note when results came from WebSearch, which is US-only and model-summarised.
- When results disagree, fetch the primary source and quote it.

## Sources

- Parallel MCP quickstart and auth table: https://docs.parallel.ai/integrations/mcp/quickstart
- Parallel Search MCP (legacy; ~25k-char excerpt cap, anonymous fast mode): https://docs.parallel.ai/integrations/mcp/search-mcp
- Parallel MCP overview and FAQ: https://parallel.ai/mcp
- Parallel pricing (free tier, $5 monthly credit, 600/min): https://parallel.ai/pricing
- Parallel tool schemas from live `tools/list` on `mcp.parallel.ai/mcp` and `search.parallel.ai/mcp` (2026-11-29)
- Jina Reader rate limit: `x-ratelimit-limit` response header from `r.jina.ai` (2026-11-29)
- Test pages:
  - https://developers.cloudflare.com/workers/static-assets/redirects/
  - https://www.bokadirekt.se/places/martin-medicinsk-massageterapeut-ab-24854
  - https://arxiv.org/pdf/1706.03762
  - https://www.cochranelibrary.com/cdsr/doi/10.1002/14651858.CD004871.pub5/pdf/CDSR/CD004871/CD004871_abstract.pdf
  - https://kroppsverkstan.se/smarta-i-nacken-2/
  - https://docs.astro.build/en/reference/configuration-reference/
  - https://www.medidraken.com/
- Search answers checked against:
  - https://docs.astro.build/en/reference/configuration-reference/
  - https://developers.google.com/search/docs/appearance/structured-data/local-business
  - https://dataforseo.com/pricing/google-serp/google-maps-serp-api
  - https://www.cochrane.org/evidence/CD004871_massage-neck-pain
  - https://www.1177.se/sjukdomar--besvar/skelett-leder-och-muskler/rygg-och-nacke/ont-i-nacke-och-axlar
  - https://searchengineland.com/google-november-2026-core-update-rollout-is-now-complete-502268
  - https://www.searchenginejournal.com/google-december-2026-core-update/598760
- Google.se SERPs: read live in the user's Chrome, 2026-11-29 (a Sunday afternoon, so open/closed states reflect that).
