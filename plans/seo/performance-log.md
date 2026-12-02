# Performance log

Keep one row per measured page and date: the numbers worth keeping from a Lighthouse run. Delete the raw reports (about 700 KB each) afterwards. To measure, use the page-speed skill: Lighthouse 13 through `npx`, with agent-browser's Chrome, summarized with `~/.agents/skills/page-speed/scripts/lh-summary.py`. Run Lighthouse from a scratch directory: on WSL each run leaves a `C:\Users\...\lighthouse.*` folder in the current directory.

**Only compare rows measured the same way.** Every row is lab mobile (Lighthouse default: Moto G-class device, simulated slow 4G), median of 3 runs, against one of:
- **Live:** https://www.medidraken.com
- **CF preview:** the build uploaded as a preview version (`npx wrangler versions upload --preview-alias <name>`). It runs on real Cloudflare Images and compression without going live, but the workers.dev host answers about 0.3 s slower than the live domain. To set it up, see the `wrangler-auth` memory note.
- Don't use `astro preview` for numbers. It skips Cloudflare Images and compression, so its image sizes and LCP don't match live.

Good thresholds: LCP < 2.5 s, CLS < 0.1, TBT < 200 ms, FCP < 1.8 s.

| Date | Page | Conditions | Score | LCP | FCP | TBT | CLS | Images | Change |
|---|---|---|---|---|---|---|---|---|---|
| 2026-11-29 | `/` | Live | 73 | 11.4 s | 2.1 s | 71 ms | 0 | 12,742 KiB | Baseline before the image fix |
| 2026-11-29 | `/` | CF preview | **89** | **3.5 s** | 1.4 s | 143 ms | 0 | **766 KiB** | Image fix (commit `perf: fix mobile LCP and image weight`) |
| 2026-11-29 | `/kurser/medicinsk-qigong/` | Live | 73 | 8.2 s | 2.3 s | 33 ms | 0 | 1,036 KiB | Baseline before the image fix |
| 2026-11-29 | `/kurser/medicinsk-qigong/` | CF preview | **95** | **2.7 s** | 1.4 s | 50 ms | 0 | **47 KiB** | Image fix |
| 2026-11-29 | `/` | Live | **89** | **3.5 s** | 1.4 s | 144 ms | 0 | **765 KiB** | Image fix deployed (matches CF preview) |
| 2026-11-29 | `/kurser/medicinsk-qigong/` | Live | **94** | **2.7 s** | 1.4 s | 127 ms | 0 | **47 KiB** | Image fix deployed |

## What to know when adding or changing images

- **Every `<Image>` and `getImage()` needs `quality`.** Without it, Cloudflare Images returns near-lossless WebP, about 8× larger. Rule: q95 if the image keeps under 85% of its detail at q80, otherwise q80. Check new images with `node scripts/image-detail-check.cjs '<its /_image/ URL on live or a CF preview>'`, which prints the verdict. `SymptomHero`, `SymptomMethods` and `SymptomMethodsThreeCol` take a `quality` value.
- **Hero images need `priority`** (eager loading with high fetch priority). The home hero is also preloaded through `getImage()`, so the preload and the `<img>` use the same URL.
- **Images in `public/` are served untransformed**, even inside `<Image>`. Import them from `src/assets` to get them resized.
- **Fonts are self-hosted through the Astro Fonts API** (`fonts` in `astro.config.mjs`, `<Font>` in `BaseLayout.astro`). Don't add Google Fonts links: they block rendering.

## Next

- Home LCP is still 3.5 s (good is under 2.5 s). The hero image is preloaded and downloads in about 0.5 s, so look at what's left: a smaller mobile hero (it's 2048 px wide, ~190 KB), and the gap between first paint (1.4 s) and LCP.
- Real-visitor data (CrUX via PageSpeed Insights) needs a `PSI_API_KEY`, and the field numbers lag about 28 days.
