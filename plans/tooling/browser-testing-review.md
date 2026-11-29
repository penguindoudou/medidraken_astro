# Browser testing review: how agents check medidraken pages

Date: 2026-11-29. Scope: an agent interacting with and testing pages (QA, visual checks, forms, responsive layout, dev-server checks). Web research and fetching are out of scope (covered in `web-research-review.md`).

Machine: WSL2 with 3.8 GB, on a Windows host with 7.7 GB. Windows often has under 1 GB free (271 MB during this review), so the real limit is Windows. C: has about 20 GB free.

## Summary

- **Keep agent-browser as the main tool.** It is fast (0.02–0.3 s per action), its output is small, and it already includes accessibility audits (axe-core), web vitals, network mocking, video and screenshot diffing. Nothing else tested fits better on this machine.
- **The biggest problems are housekeeping, not features:**
  1. Every session shares the *default* browser. During this review, another Claude session's browser activity reset mine mid-test.
  2. The memory hook has false positives, and its Chrome count is wrong.
  3. Idle browsers stay alive for an hour by default.
  4. The skill tells the agent to load about 9–10k tokens of docs before the first command.
- **The web-perf skill can't run right now.** It needs a `chrome-devtools` MCP server that isn't configured, and the config snippet in the skill uses another tool's format (`"type": "local"`), not Claude Code's.
- **For checks you can rerun, add a small project script and skill** (drafts below, script tested). Later, if a regression suite is wanted, add the Playwright test runner reusing agent-browser's Chrome.
- **Upgrade agent-browser from 0.38.1 to 0.45.0.** You get stale-ref errors, `diff snapshot` / `diff url`, cleanup of temp profiles left by killed daemons, and fill/select pre-checks.
- **Side finding:** the live `/kontakt` page has 4 axe violations: missing labels on the 3 interest checkboxes (critical), nested interactive controls, untitled map iframes, and low contrast on `text-neutral-500` text.

## Done on 2026-11-29 (after the review)

| Item | Status |
|---|---|
| agent-browser 0.38.1 → **0.45.0** | Done. npm skipped the postinstall script, which isn't needed: the global command already points at the native binary. `skills get core` dropped from 37.7 KB to 18.3 KB (~5k tokens) |
| Chrome for Testing 154 → **158** | Done (`agent-browser install`, 413 MB); the old 154 folder was deleted |
| **One browser per Claude session** | Done: `~/.claude/hooks/browser-session.sh`, registered as SessionStart (`start`) and SessionEnd (`end`) in `~/.claude/settings.json`. Start writes `AGENT_BROWSER_SESSION=cc-<first 8 of session id>` and `AGENT_BROWSER_IDLE_TIMEOUT_MS=600000` to `$CLAUDE_ENV_FILE`. End closes that browser (0.24 s; harmless if none is open). Tested with simulated hook input; the idle timeout closed an unused browser after 16 s at a 15 s setting. Takes effect in sessions started after the change. Subagents in a session share its browser |
| **Memory guard fixes** | Done: `browser-memory-guard.sh` now checks only commands where agent-browser is the program and could start Chrome. Commands that merely mention the name (`npm view agent-browser`, `grep agent-browser`) pass, as do the `close`, `skills`, `session`, `doctor`, `install`, `upgrade`, `state` and help/version subcommands. It counts browsers instead of processes, names the session's own browser, and says not to use `close --all`. Tested on 24 command shapes; a normal check adds ~0.5 s. Backups: the session scratchpad |
| **web-perf without MCP** | Done: `~/.claude/skills/web-perf/SKILL.md` now uses agent-browser `vitals`/`profiler`/`a11y`, Lighthouse 13.6.0 via `npx` with agent-browser's Chrome, and the PageSpeed Insights API (optional, needs `PSI_API_KEY`). New `scripts/lh-summary.py` turns a 700 KB report into ~2.5 KB. Nothing is permanently loaded: the skill's description is the only thing in context until it's used. Note: this skill came with the Cloudflare skills bundle, so a bundle update may overwrite the edit |
| PageSpeed Insights API | **Needs a key** (free: Google Cloud project, enable the PageSpeed Insights API, create an API key). None exists yet. The skill reads `$PSI_API_KEY` or the file `~/.config/pagespeed/api-key` (chmod 600). Without a key the shared quota returns 429. Using the GSC service account for it was blocked, as that account's credentials are meant for GSC only |
| `/kontakt` accessibility | Fixed in this branch (not committed): the interest cards are now `role="checkbox"` with `aria-checked`, and hidden inputs replace the nested checkboxes. Map iframes have titles. 7 gray text spots go from `neutral-500` to `neutral-600`. Axe: 4 violations live → 1 local (only the orange team labels) |
| Orange text contrast | **Tried and reverted.** A same-hue darker orange (#965E0E, 4.75–5.4:1) for 84 text uses looked worse than live, so the brand orange #E89215 stays (2.46:1 on white; axe will keep flagging the small orange labels, an accepted finding). The gray `neutral-500` → `neutral-600` changes stay |
| Found on the way | Live home page, mobile Lighthouse: LCP 11.2 s. The hero image is lazy-loaded, and images are served at 2048–2556 px (up to 4.7 MB). Flagged as a separate task |
| Image fix (separate session) | Verified locally, not committed: home mobile perf 72 → 82, LCP 8.7 → 4.6 s, images 1831 → 390 KiB on preview. Cause: Cloudflare Images without `q` returns near-lossless WebP about 7× larger; fixed with `quality={80}`, `priority` on heroes, a preloaded home hero, responsive sizes, a resized logo and self-hosted fonts |
| Lighthouse on WSL leaves a profile folder | Each run leaves a ~16 MB Chrome profile named literally `C:\Users\...\lighthouse.XXXX` in the working directory. The web-perf snippet now runs from `/tmp/lh-run` and deletes it; one stray folder in this worktree was removed |

**Loading only the parts of the agent-browser docs that are needed:** not worth it now. On 0.45 the doc is ~5k tokens, loaded only in sessions that use a browser. A trimmed cheat sheet in the upstream skill stub would be overwritten by skill updates and could drift from the installed version. If the `check-page` project skill (4.5) gets built, it can carry a short cheat sheet for routine checks, plus a rule to load `skills get core` whenever a command fails or isn't listed.

## 1. Current setup (as found, before the changes above)

| Piece | State | Notes |
|---|---|---|
| agent-browser CLI | 0.38.1 (2026-09-16), Chrome 154 in `~/.agent-browser/browsers` (394 MB) | Latest is **0.45.0** (2026-11-25); 15 releases behind |
| Skill `~/.claude/skills/agent-browser` | Symlink to `~/.agents/skills/agent-browser/SKILL.md` (upstream stub) | The stub says to run `agent-browser skills get core` first: **37.7 KB ≈ 9–10k tokens**. `--full` is 143 KB ≈ 36k tokens |
| Hook `browser-memory-guard.sh` | PreToolUse(Bash), `if: Bash(*agent-browser*)` | Works, but has the issues below |
| Memory rule `browser-use.md` | curl for content, agent-browser for visuals, Chrome extension only when the user wants to watch | Sound; add the session rule (below) |
| web-perf skill | Installed | **Can't run**: no `chrome-devtools` MCP server configured (global or project), and the snippet it suggests isn't Claude Code syntax |
| Project tests / CI | None (no `.github/`, no test deps) | Deploys go through Cloudflare |
| Playwright browsers | None in `~/.cache/ms-playwright` | Good: nothing to clean up |

### Hook issues

1. **False positives.** The hook blocks any command where `agent-browser` is followed by a word, even when no browser starts. During this review it blocked `npm view agent-browser repository.url`. It would also block `agent-browser skills get core`, `session list` and `doctor`, which are exactly what you need when memory is low.
2. **Wrong Chrome count.** It said "9 agent-browser Chrome instance(s)" when one browser was running, because `pgrep -fc` counts Chrome *processes*. One headless Chrome is about 15 processes.
3. **The message suggests `agent-browser close` without a session.** That only closes the default session. Some agents respond with `close --all`, which also kills other Claude sessions' browsers. That is the likely cause of the reset I saw mid-test.
4. Fine as is: the Windows-side check (0.4 s, via `node.exe`), the thresholds, and silence unless it blocks.

### Changes in 0.38.2 → 0.45.0 that matter here

From the upstream CHANGELOG:
- **0.44:** `diff snapshot` (compares with the tab's previous snapshot when given no baseline). `diff url <a> <b> --screenshot --full` can compare **live and local pages side by side**. Refs from a reloaded page now fail with "no longer loaded" instead of acting on the wrong element. `fill`/`check`/`select` return codes such as `not_editable`, `disabled` and `option_not_found`. Viewport and media settings survive a relaunch. **Temp Chrome profiles from killed daemons are cleaned up after 2 h.** Unknown flags are rejected.
- **0.43:** faster snapshots of large pages; hints for unnamed or duplicate controls.
- **0.42:** the core skill now prefers snapshots over screenshots (cheaper). Requires Node 22+ (we have 24). Saved flows (experimental).
- **0.41:** `agent-browser mcp call <tool> '<json>'`.
- **0.39.x:** clicks on hidden or disabled elements now error instead of falsely succeeding. Wedged tabs get replaced. `wait --download`.
- **0.38.2:** adds `--disable-dev-shm-usage` when `/dev/shm` is under 256 MB (ours is 1.9 GB, so not needed).
- Not relevant: Firefox / Ladybird / Obscura engines, eve and Vercel Sandbox integrations.

### Features already in 0.38.1 that we don't use

| Feature | Command | Use here |
|---|---|---|
| Named sessions | `--session` / `AGENT_BROWSER_SESSION`, `session id --scope worktree` | **Yes**: one browser per Claude session or worktree |
| Idle timeout | `AGENT_BROWSER_IDLE_TIMEOUT_MS` (default 1 h) | **Yes**: 10 min would have prevented most of the 2026-11-29 incident |
| Cheaper screenshots | `screenshot --if-changed` (62 bytes when unchanged) | Yes, when re-checking after a CSS edit |
| Delta snapshots | `snapshot -i --delta` | Little gain: once the form expanded it printed the full tree again |
| Accessibility audit | `a11y --tags wcag2a,wcag2aa` (axe-core 4.12) | **Yes**: found real issues on `/kontakt` |
| Web vitals | `vitals <url>` | Yes, for a quick look. Home page: TTFB 137 ms, FCP 608 ms, LCP 2.44 s (hero image), CLS 0 |
| Network mocking | `network route <glob> --abort / --body` | Yes: block Google Maps iframes in checks (3 per page on `/kontakt`) |
| Annotated screenshots | `screenshot --annotate` | Occasionally, when refs are ambiguous |
| Batch | `batch '["open",…]' '[…]'` | Yes: fewer round trips per check |
| Video | `record start x.webm --contact-sheet` | Rarely: to show the user a flow |
| Exploratory QA skill | `agent-browser skills get dogfood` | For bug hunts |
| MCP server mode | `agent-browser mcp` | No: the CLI costs less context |
| Cloud browsers / providers | `--provider`, AgentCore | Not needed (see section 3) |

## 2. Hands-on test (live site, 2026-11-29)

Target: `https://www.medidraken.com/kontakt` (forms + 3 map iframes, so the heaviest page). Run against the live site because this worktree's `astro.config.mjs` doesn't set `cacheDir`, so (per the worktree dev-server notes) symlinking `node_modules` isn't safe, and RAM was tight. Named session `review-test`.

| Step | Time | Output | ≈ Tokens |
|---|---|---|---|
| `open` (cold, starts Chrome) | 5.0 s | 96 B | 25 |
| `open` (warm) | 1.3 s | 63 B | 20 |
| `snapshot` (full tree) | 0.19 s | 8.8 KB | 2,400 |
| `snapshot -i` | 0.2 s | 3.6 KB | 1,000 |
| `snapshot -i -c` | 0.17 s | 3.6 KB (no gain with `-i`) | 1,000 |
| `snapshot -i` after opening "Symtom & Besvär" | 0.13 s | 5.2 KB | 1,400 |
| `fill` / `click` / `find label … fill` | 0.02–0.07 s | 9 B | – |
| `set viewport` | 0.01–0.06 s | 9 B | – |
| `screenshot` (viewport) | 0.08–0.3 s | ~190 B path | image read: 375×812 ≈ 400, 768×1024 ≈ 1,050, 1280×800 ≈ 1,400 |
| `screenshot --full` 1280 | 0.75 s | 1280×4080 PNG | ≈ 1,000, but shrunk so far the text is unreadable |
| `screenshot --if-changed` (unchanged) | 0.09 s | 62 B | 15 |
| `a11y --tags wcag2a,wcag2aa` | 0.5–1.2 s | 2.0 KB | 550 |
| `vitals <url>` | 3.9 s | 258 B | 70 |
| `close` | 0.3 s | – | – |
| Draft `check-page.sh` (3 widths + errors + a11y) | **6.3 s total** | **830 B** | **≈ 250** |

**Form:** I filled name, email and phone, ticked Nyköping and opened "Symtom & Besvär", all via refs, and the snapshot reflected the state (`checked=true`, values shown). `checkValidity()` then reported that `message` becomes required, and that rule is set by Alpine, so the snapshot doesn't show it. I did **not** submit, because a real submit sends a Telegram message.

**Layout:** no horizontal overflow at 375/768/1280. The screenshots looked right.

**Memory:** one headless Chrome with this page used **650–730 MB PSS**, peaking at **~800 MB** in the 3-width script. Plus the daemon (~10 MB). `close` freed ~440 MB of WSL "used" memory within a second. With the dev server (~900 MB), one browser plus the dev server is about 1.6–1.7 GB: that fits in WSL, but Windows-side headroom is often what runs out first.

**Takeaways on cost:**
- Agent round trips dominate, not the tool. Batch commands, or use a script, so a page check takes 1 turn instead of 10.
- Prefer `snapshot -i` (≈1k tokens) and `eval` checks (scroll width, `checkValidity`, counts) over images.
- Read screenshots only when judging looks. At 375 px they are cheap (~400 tokens); at 1280 px they cost about 3× as much.
- Skip `--full` screenshots for judging details: the text is shrunk too far to read.
- The fixed cost is loading `skills get core` (~9–10k tokens). A project skill with a 40-line cheat sheet avoids it for routine checks.

## 3. Alternatives and complements

| Tool | What it adds | Fit here | Verdict |
|---|---|---|---|
| **agent-browser** (have) | Agent-first CLI, refs, a11y, vitals, routes, diff (0.44+) | Low tokens, ~700 MB, closes cleanly | **Keep as main tool**; upgrade |
| **Playwright test runner** `@playwright/test` 1.65.1 | Rerunnable specs, `expect` assertions, `toHaveScreenshot` visual regression, HTML report, `@axe-core/playwright` 4.14 | ~10 MB in `node_modules`; can reuse agent-browser's Chrome via `executablePath` (no ~280 MB Playwright browser download; check that 1.65 works with Chrome 154). `workers: 1` keeps it to one browser | **Good fit, phase 2**: when you want a regression suite (every page 200, no overflow, form validation, honeypot submit, nav menu, screenshot baselines) |
| **Chrome DevTools MCP** `chrome-devtools-mcp` 1.14.0 | Performance traces with insights (LCP breakdown, render-blocking, third-party), network and console | Needs its own Chrome (no Chrome in WSL, so point it at agent-browser's binary), ~400–700 MB while running. Claude Code defers MCP tools, so the context cost is small until used | **Add only for perf work**, project or local scope, headless + isolated, so the web-perf skill works. Remove or disable afterwards |
| **Playwright MCP** `@playwright/mcp` 0.0.86 | Same snapshot/ref model as agent-browser, via MCP | Duplicates agent-browser; a long-lived browser while the server runs | **Skip** |
| **Claude in Chrome** (have) | Drives your own Chrome on Windows, so you can watch | No WSL RAM (uses Windows RAM); your profile/logins | **Keep** for "show me" only, as in the memory rule |
| **Lighthouse CLI** `lighthouse` 13.6.0 | Lab scores + audits (perf, a11y, SEO, best practices) | One-off `npx` run with `CHROME_PATH` set to agent-browser's Chrome: no extra browser, ~500 MB while running | **Occasional**: before or after perf/SEO changes |
| **Lighthouse CI** `@lhci/cli` 0.16.1 | Budgets/assertions across runs, history | Built for CI; we have none. Several Lighthouse runs per page is heavy here | **Skip for now**; revisit if GitHub Actions is added |
| **PageSpeed Insights API** | Lighthouse run on Google's machines + real-user (CrUX) field data | **Zero local RAM**; live site only; free with an API key | **Good fit** for live perf checks (a curl call) |
| **Browserbase / Stagehand** 4.5.0 | Cloud browsers; `act()`/`extract()` via an LLM | Paid; moves browsing off the machine but adds latency, an account, and a second LLM. agent-browser can already use cloud providers if ever needed | **Skip**. Fallback only if local RAM truly blocks |
| **browser-use** (Python) 1.0.9 | Autonomous browser agent with its own LLM loop | Duplicates what Claude already does, plus a Python stack and API costs | **Skip** |
| **Visual regression** | | | |
| – Playwright `toHaveScreenshot` | Pixel diff against baselines in the repo | Free, local, uses the runner above | **Best option** when wanted |
| – agent-browser `diff url` / `screenshot --if-changed --threshold` | Ad-hoc compare (live vs local, before vs after) | Already there (diff needs 0.44+) | **Use for ad-hoc checks** |
| – BackstopJS 6.3.25 | Older visual regression tool | Last release 2024-09 | Skip |
| – Percy / Chromatic / Argos | Hosted review UI | Paid or account, overkill for one small site | Skip |
| **pa11y-ci** 5.0.0 | a11y across a URL list | Same axe engine agent-browser already embeds | Skip |

## 4. Proposed improvements

Marked **[global]** where they touch `~/.claude` or global installs (needs your OK), and **[project]** for repo files.

### 4.1 Upgrade agent-browser [global]

```bash
npm i -g agent-browser@0.45.0
```

```bash
agent-browser install
```

The upgrade may download a newer Chrome (~400 MB). Afterwards, delete the old `~/.agent-browser/browsers/chrome-154.*` so disk use stays flat, then run `agent-browser doctor --offline --quick`.

### 4.2 One browser per Claude session, closed when the session ends [global hooks]

This fixes both the shared-default-session reset and leftover Chromes.
- **SessionStart hook:** write `export AGENT_BROWSER_SESSION=cc-<first 8 chars of session_id>` and `export AGENT_BROWSER_IDLE_TIMEOUT_MS=600000` to `$CLAUDE_ENV_FILE`. Every later Bash call in that session then gets its own browser and a 10-minute idle timeout, without the agent remembering.
- **SessionEnd hook:** `agent-browser --session cc-<id> close` (fast, ~0.3 s).
- Add to the memory rule: "never `close --all`; it kills other sessions' browsers."

### 4.3 Fix the memory hook [global]

- Only check commands where `agent-browser` is the command itself (start of line, or after `;`, `&&`, `|`, `(`). Then `npm view agent-browser …` and `grep agent-browser` pass.
- Let through subcommands that never start Chrome: `close`, `skills`, `session`, `doctor`, `--version`, `--help`, `dashboard stop`, `state list|show`.
- Count browsers, not processes: count Chrome processes without `--type=`, or use `agent-browser session list`.
- Reword the message: "Run `agent-browser session list`, then close your own session (`agent-browser close`); don't use `close --all`."
- Optional: treat scripts that call agent-browser the same way (e.g. `*check-page.sh*`). The script below has its own memory check too.

### 4.4 Make web-perf usable [project or local MCP config]

Either:
- Register Chrome DevTools MCP only while doing perf work, so normal sessions don't load it:
  ```bash
  claude mcp add chrome-devtools --scope local -- npx -y chrome-devtools-mcp@1.14.0 --headless --isolated --executablePath=/home/wisel/.agent-browser/browsers/chrome-154.0.8037.57/chrome
  ```
  (Check the flag names with `npx chrome-devtools-mcp@1.14.0 --help` first.)
- Or skip the MCP: use `agent-browser vitals` + `profiler`, Lighthouse CLI with `CHROME_PATH`, and the PageSpeed Insights API for live field data. Then edit the web-perf skill's "STOP if MCP missing" step to fall back to these.

### 4.5 Project skill `check-page` [project: `.claude/skills/check-page/SKILL.md`]

Triggers: "check my page", "how does X look on mobile", "test the form", "did my CSS change break anything". Contents (about 40 lines, so routine checks don't load the 10k-token core skill):
1. **Pick the target.** Prefer the local dev server (`http://127.0.0.1:4400/<path>`) when one is running in this checkout (`npx astro dev status`); otherwise use the live site, but never submit forms there.
2. **Run the script first:** `bash scripts/qa/check-page.sh <url>`. It covers overflow at 375/768/1280, page errors, axe, and screenshots in `.cache/qa/`.
3. **Read screenshots only to judge looks.** Start with 375 (cheapest); 1280 only if desktop matters. No `--full` for detail.
4. **For interaction:**
   - Use your own session (already set by the hook in 4.2).
   - Run `snapshot -i`, act on `@eN` refs, and re-snapshot after each page change.
   - Check validity with `eval` (`form.checkValidity()`, `:invalid` names), since Alpine sets `required` at runtime.
5. **Forms:**
   - Local: submitting with no Telegram env should show the error state.
   - Either target: filling the hidden `website` honeypot redirects to `?skickat=1` without sending anything. That's the only safe submit on live.
6. **Block Google Maps iframes:** `network route "**/maps/embed**" --abort`.
7. **Always `agent-browser close` when done.** Never `close --all`.
8. On trouble, load `agent-browser skills get core`.

### 4.6 Rerunnable script [project: `scripts/qa/check-page.sh`]

Tested on 2026-11-29 against live `/kontakt`: 6.3 s, 830 bytes of output, peak ~800 MB, browser closed on exit.

```bash
#!/usr/bin/env bash
# check-page.sh <url> [out-dir] — responsive + a11y check of one page with agent-browser.
set -uo pipefail
url=${1:?usage: check-page.sh <url> [out-dir]}
out=${2:-.cache/qa}; mkdir -p "$out"
avail=$(awk '/^MemAvailable:/ {print int($2/1024)}' /proc/meminfo)
[ "$avail" -lt 800 ] && { echo "ABORT: only ${avail} MB available in WSL"; exit 2; }
export AGENT_BROWSER_SESSION="${AGENT_BROWSER_SESSION:-qa-$(basename "$PWD")}"
ab() { agent-browser "$@"; }
trap 'ab close >/dev/null 2>&1' EXIT
slug=$(printf '%s' "$url" | sed -E 's#https?://[^/]+/?##; s#/$##; s#[^a-zA-Z0-9]+#-#g'); slug=${slug:-home}
ab open >/dev/null                                   # clean launch so routes apply to the first load
ab network route "**/maps/embed**" --abort >/dev/null
ab network route "**google.com/maps**" --abort >/dev/null
fail=0
for w in 375 768 1280; do
  case $w in 375) h=812;; 768) h=1024;; *) h=800;; esac
  ab set viewport $w $h >/dev/null
  ab open "$url" >/dev/null || { echo "FAIL $w: could not open"; fail=1; continue; }
  ow=$(ab eval "document.documentElement.scrollWidth - innerWidth" 2>/dev/null | tr -dc '0-9-')
  ab screenshot "$out/$slug-$w.png" >/dev/null
  if [ "${ow:-0}" -gt 0 ]; then
    wide=$(ab eval "[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,3).map(e=>e.tagName+'.'+[...e.classList].slice(0,3).join('.')).join(' | ')")
    echo "FAIL $w: horizontal overflow ${ow}px: $wide"; fail=1
  else echo "ok   $w: no horizontal overflow"; fi
done
errs=$(ab errors 2>/dev/null); [ -n "$errs" ] && { echo "FAIL page errors:"; echo "$errs" | head -5; fail=1; } || echo "ok   no page errors"
ab a11y --tags wcag2a,wcag2aa 2>/dev/null | awk '/^incomplete/{exit} /^axe-core|^\[(critical|serious)\]/{print "a11y " $0}'
echo "screenshots: $out/$slug-{375,768,1280}.png"
exit $fail
```

Later additions:
- A `pages.txt` list, with a loop over it for a whole-site pass. Reuse one browser rather than closing between pages.
- With 0.45: `agent-browser diff url https://www.medidraken.com/<p> http://127.0.0.1:4400/<p> --screenshot` to compare local changes against live.

### 4.7 Phase 2: Playwright regression suite [project, needs install]

Do this only if the script stops being enough.
- `@playwright/test` as a devDependency, `playwright.config.ts` with:
  - `workers: 1`
  - `use.launchOptions.executablePath` set to agent-browser's Chrome, so nothing is downloaded
  - `webServer` running `astro preview` (or the dev server on 4400)
  - projects for 375/768/1280
- Specs:
  - every sitemap page returns 200 with no console errors
  - no horizontal overflow
  - mobile nav opens and closes
  - contact and offert forms: required fields, Alpine-conditional fields, honeypot submit leads to `?skickat=1`
  - `@axe-core/playwright` with no new critical issues
  - `toHaveScreenshot` for ~5 key pages
- Run with `npx playwright test` before larger CSS or layout changes.

### 4.8 Fix the a11y issues found on `/kontakt` [project, separate task]

- Add labels to the `interest_*` checkboxes, and avoid nesting a checkbox inside a clickable `div`.
- Add `title` to the map iframes.
- Darken `text-neutral-500` on light backgrounds.

## 5. Decisions needed

1. Upgrade agent-browser to 0.45.0 (4.1)?
2. Add SessionStart/SessionEnd hooks for per-session browsers + 10-min idle timeout (4.2)?
3. Apply the hook fixes (4.3)?
4. web-perf: add Chrome DevTools MCP at local scope, or switch the skill to agent-browser + Lighthouse + PageSpeed Insights (4.4)?
5. Create the project skill + script (4.5, 4.6) now; Playwright suite (4.7) later or not at all?
