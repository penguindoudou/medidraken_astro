# Performance log

One row per measured page and date: the numbers worth keeping from a Lighthouse or PageSpeed run, so the raw reports (~600 KB each) can be deleted once acted on. How to measure: the global web-perf skill (`~/.claude/skills/web-perf/SKILL.md`, summarizer `scripts/lh-summary.py`).

**Conditions matter:** only compare rows measured the same way.
- *Lab mobile:* Lighthouse 13 default (Moto G-class emulation, simulated slow 4G), median of 3 runs unless noted.
- *Preview:* `npm run build` + `astro preview` on this machine. Images there come from the local build, not Cloudflare Images, so image KiB differs from live.
- *Live:* https://www.medidraken.com.

Thresholds (good): LCP < 2.5 s, CLS < 0.1, TBT < 200 ms, FCP < 1.8 s.

| Date | Page | Conditions | Score | LCP | FCP | TBT | CLS | Images | Change / commit |
|---|---|---|---|---|---|---|---|---|---|
| 2026-11-29 | `/` | Live, lab mobile, median of 3 | 72 | 11.4 s | 2.3 s | 44 ms | 0 | 12,743 KiB | Baseline before the image fix |
| 2026-11-29 | `/kurser/medicinsk-qigong/` | Live, lab mobile, median of 3 | 73 | 8.2 s | 2.2 s | 35 ms | 0 | 1,036 KiB | Baseline before the image fix |
| 2026-11-29 | `/` | Preview, lab mobile, median of 3 | 72 → **82** | 8.7 → **4.6 s** | 2.5 → 2.0 s | 30 → 36 ms | 0.02 → 0 | 1,831 → **390 KiB** | Image fix (worktree `eager-cori-e6cfae`, not yet committed): `quality={80}` on all `<Image>`, `priority` on heroes, preloaded home hero, responsive widths, resized logo, self-hosted Inter/Lora. Estimated live images after deploy: ~434 KiB |
| 2026-11-29 | `/kurser/medicinsk-qigong/` | Preview, lab mobile, median of 3 | 75 → **88** | 5.4 → **3.6 s** | 2.6 → 2.0 s | 70 → 97 ms | 0.068 → 0 | 383 → **46 KiB** | Same image fix |

## Findings worth remembering

- **Cloudflare Images without a `q` parameter returns near-lossless WebP, about 7× larger than quality 80.** Always set `quality` on Astro `<Image>`/`getImage()`.
- The home hero image was `loading="lazy"` while being the LCP element. Heroes need `priority` (eager + high fetch priority).
- Google Fonts CSS was render-blocking (~900 ms on mobile lab); now self-hosted via the Astro Fonts API (in the image fix).

## To do

- After the image fix is deployed, re-measure the two pages live (lab mobile, median of 3) and add rows.
