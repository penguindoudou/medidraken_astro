# Work Log — Medidraken Content Changes

> **Purpose:** File-level record of every content change pushed to production.
> Read this before any GSC session. If a page has an entry less than **14 days old**, skip it — GSC data is stale relative to the change.
>
> Run `npm run gsc:log` to auto-populate from recent git commits.

---

## How to read this file

Each entry: `path/to/file.astro — what changed | measure after: YYYY-MM-DD | full check: YYYY-MM-DD`

Entries are grouped by deploy date (the day the commit was pushed to main).

- **measure after** = deploy date + 14 days (minimum GSC lag for content changes). Wait until then before treating any GSC signal for that page as actionable.
- **full check** = deploy date + 30 days. Snapshots cover the last 30 days, so a fetch on this date holds no pre-change data. Compare it with a snapshot fetched on deploy day.

Older entries have only a measure-after date, counted from the day the log was updated.

---

<!-- WORK-LOG-START -->
## 2026-11-30
<!-- hash:de57a7b09a0c8c0124311aba1dd4011cb8190e8f -->
- [refactor(images): name the image quality levels, trim comments] | measure after: 2026-12-14 | full check: 2026-12-30
  - `src/pages/behandling/akupunktur.astro`
  - `src/pages/behandling/index.astro`
  - `src/pages/behandling/medicinsk-kinesisk-massage.astro`
  - `src/pages/behandling/oljemassage.astro`
  - `src/pages/for-foretag/foretagsevent-aktiviteter.astro`
  - `src/pages/for-foretag/halsa-pa-arbetsplatsen.astro`
  - `src/pages/for-foretag/index.astro`
  - `src/pages/for-foretag/kontakt-offert.astro`
  - `src/pages/for-foretag/samarbeten-halsoforetag.astro`
  - `src/pages/friskvardsbidrag.astro`
  - `src/pages/index.astro`
  - `src/pages/kontakt.astro`
  - `src/pages/kurser/index.astro`
  - `src/pages/kurser/instruktorsutbildning.astro`
  - `src/pages/kurser/medicinsk-qigong/helgkurser.astro`
  - `src/pages/kurser/medicinsk-qigong/index.astro`
  - `src/pages/kurser/medicinsk-qigong/privatundervisning.astro`
  - `src/pages/kurser/medicinsk-qigong/veckokurser.astro`
  - `src/pages/kurser/tai-chi/helgkurser.astro`
  - `src/pages/kurser/tai-chi/index.astro`
  - `src/pages/kurser/tai-chi/privatundervisning.astro`
  - `src/pages/kurser/tai-chi/veckokurser.astro`
  - `src/pages/legal/anvandarvillkor.astro`
  - `src/pages/legal/cookie-policy.astro`
  - `src/pages/legal/integritetspolicy.astro`
  - `src/pages/na-dina-halsomal/forbattra-balans-rorlighet-kroppskontroll.astro`
  - `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro`
  - `src/pages/na-dina-halsomal/oka-energi-livskraft.astro`
  - `src/pages/na-dina-halsomal/stark-fokus-mental-styrka.astro`
  - `src/pages/na-dina-halsomal/starka-motstandskraften.astro`
  - `src/pages/om-oss.astro`
  - `src/pages/presentkort.astro`
  - `src/pages/symtom/huvudvark/balansproblem.astro`
  - `src/pages/symtom/huvudvark/index.astro`
  - `src/pages/symtom/huvudvark/migran.astro`
  - `src/pages/symtom/huvudvark/spanningshuvudvark-stresshuvudvark.astro`
  - `src/pages/symtom/ledvark-idrottsskador/index.astro`
  - `src/pages/symtom/ledvark-idrottsskador/ont-i-hofter-hoftbesvar.astro`
  - `src/pages/symtom/ledvark-idrottsskador/ont-i-knan-knabesvar.astro`
  - `src/pages/symtom/ledvark-idrottsskador/tennisarmbage-musarm.astro`
  - `src/pages/symtom/nacke-axlar-skuldror/index.astro`
  - `src/pages/symtom/nacke-axlar-skuldror/nacksparr-stel-nacke.astro`
  - `src/pages/symtom/nacke-axlar-skuldror/ont-i-axlar-skuldror.astro`
  - `src/pages/symtom/ofta-forkyld.astro`
  - `src/pages/symtom/rygg-landrygg/akut-ryggont.astro`
  - `src/pages/symtom/rygg-landrygg/index.astro`
  - `src/pages/symtom/rygg-landrygg/ischias.astro`
  - `src/pages/symtom/rygg-landrygg/langvarig-vark-stelhet-landrygg.astro`
  - `src/pages/symtom/somnproblem.astro`
  - `src/pages/symtom/utbrandhet-trotthet.astro`
  - `src/pages/upplevelser/halsoresor.astro`
  - `src/pages/upplevelser/index.astro`
  - `src/pages/upplevelser/skraddarsydda-halsodagar.astro`
  - `src/pages/upplevelser/workshops-gruppaktiviteter.astro`
## 2026-11-29
<!-- hash:12cc6f62aad6b4dabde487290e268f421aad721f -->
- [perf: fix mobile LCP and image weight] | measure after: 2026-12-13 | full check: 2026-12-29
  - `src/pages/behandling/akupunktur.astro`
  - `src/pages/behandling/index.astro`
  - `src/pages/behandling/medicinsk-kinesisk-massage.astro`
  - `src/pages/behandling/oljemassage.astro`
  - `src/pages/for-foretag/foretagsevent-aktiviteter.astro`
  - `src/pages/for-foretag/halsa-pa-arbetsplatsen.astro`
  - `src/pages/for-foretag/index.astro`
  - `src/pages/for-foretag/kontakt-offert.astro`
  - `src/pages/for-foretag/samarbeten-halsoforetag.astro`
  - `src/pages/friskvardsbidrag.astro`
  - `src/pages/index.astro`
  - `src/pages/kontakt.astro`
  - `src/pages/kurser/index.astro`
  - `src/pages/kurser/instruktorsutbildning.astro`
  - `src/pages/kurser/medicinsk-qigong/helgkurser.astro`
  - `src/pages/kurser/medicinsk-qigong/index.astro`
  - `src/pages/kurser/medicinsk-qigong/privatundervisning.astro`
  - `src/pages/kurser/medicinsk-qigong/veckokurser.astro`
  - `src/pages/kurser/tai-chi/helgkurser.astro`
  - `src/pages/kurser/tai-chi/index.astro`
  - `src/pages/kurser/tai-chi/privatundervisning.astro`
  - `src/pages/kurser/tai-chi/veckokurser.astro`
  - `src/pages/legal/anvandarvillkor.astro`
  - `src/pages/legal/cookie-policy.astro`
  - `src/pages/legal/integritetspolicy.astro`
  - `src/pages/na-dina-halsomal/forbattra-balans-rorlighet-kroppskontroll.astro`
  - `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro`
  - `src/pages/na-dina-halsomal/oka-energi-livskraft.astro`
  - `src/pages/na-dina-halsomal/stark-fokus-mental-styrka.astro`
  - `src/pages/na-dina-halsomal/starka-motstandskraften.astro`
  - `src/pages/om-oss.astro`
  - `src/pages/presentkort.astro`
  - `src/pages/symtom/huvudvark/balansproblem.astro`
  - `src/pages/symtom/huvudvark/index.astro`
  - `src/pages/symtom/huvudvark/migran.astro`
  - `src/pages/symtom/huvudvark/spanningshuvudvark-stresshuvudvark.astro`
  - `src/pages/symtom/ledvark-idrottsskador/index.astro`
  - `src/pages/symtom/ledvark-idrottsskador/ont-i-hofter-hoftbesvar.astro`
  - `src/pages/symtom/ledvark-idrottsskador/ont-i-knan-knabesvar.astro`
  - `src/pages/symtom/ledvark-idrottsskador/tennisarmbage-musarm.astro`
  - `src/pages/symtom/nacke-axlar-skuldror/index.astro`
  - `src/pages/symtom/nacke-axlar-skuldror/nacksparr-stel-nacke.astro`
  - `src/pages/symtom/nacke-axlar-skuldror/ont-i-axlar-skuldror.astro`
  - `src/pages/symtom/ofta-forkyld.astro`
  - `src/pages/symtom/rygg-landrygg/akut-ryggont.astro`
  - `src/pages/symtom/rygg-landrygg/index.astro`
  - `src/pages/symtom/rygg-landrygg/ischias.astro`
  - `src/pages/symtom/rygg-landrygg/langvarig-vark-stelhet-landrygg.astro`
  - `src/pages/symtom/somnproblem.astro`
  - `src/pages/symtom/utbrandhet-trotthet.astro`
  - `src/pages/upplevelser/halsoresor.astro`
  - `src/pages/upplevelser/index.astro`
  - `src/pages/upplevelser/skraddarsydda-halsodagar.astro`
  - `src/pages/upplevelser/workshops-gruppaktiviteter.astro`
<!-- hash:68aad026cb4e3a47c413d50c7020e0e4c1cdf13f -->
- `src/pages/kontakt.astro` — fix(kontakt): accessible interest cards, map titles, readable hint text | measure after: 2026-12-13 | full check: 2026-12-29
<!-- hash:aa9fc386193c1cdcdf21340dce5ca13ff71f7fb3 -->
- [fix(artiklar): hide footer link and noindex list while no article is published] | measure after: 2026-12-13 | full check: 2026-12-29
  - `src/pages/artiklar.astro`
  - `src/pages/artiklar/[slug].astro`
<!-- hash:980a0f467242bfc2e9c6d45fcfafc3e9e57f0c6d -->
- `src/pages/artiklar/[slug].astro` — fix(artiklar): skip draft articles in production build | measure after: 2026-12-13 | full check: 2026-12-29
## 2026-11-16
<!-- hash:0916244e55f43aca81716ee5e14c841b8b27f837 -->
- `src/pages/symtom/nacke-axlar-skuldror/nacksparr-stel-nacke.astro` — fix(nacksparr): update hero CTA button text to Behandla Nacke | measure after: 2026-12-13
## 2026-08-04
<!-- hash:eeba2277030206853329d20bba2d60641ddd2d0b -->
- [seo: fix tai chi nyköping cannibalization] | measure after: 2026-08-19
  - `src/pages/for-foretag/halsa-pa-arbetsplatsen.astro`
  - `src/pages/kurser/index.astro`
  - `src/pages/kurser/tai-chi/index.astro`
  - `src/pages/upplevelser/workshops-gruppaktiviteter.astro`
## 2026-07-31
<!-- hash:5c52314a150421cd153550ba8cde072d5d68b93c -->
- `src/pages/artiklar.astro` — artiklar: update intro and CTA copy to match service naming | measure after: 2026-08-14
<!-- hash:cd5248f5fefce6ea61621053dda1e602a84c5532 -->
- `src/pages/na-dina-halsomal/stark-fokus-mental-styrka.astro` — copy: replace AI calques with plain Swedish on stark-fokus page | measure after: 2026-08-14
<!-- hash:60c0c3da87d70c1e299f63dd16f14914c7e0921a -->
- `src/pages/na-dina-halsomal/stark-fokus-mental-styrka.astro` — seo: align H1 with title tag on stark-fokus page | measure after: 2026-08-14
<!-- hash:3bc014e9a09535349531742bdbd93d815e91c290 -->
- `src/pages/na-dina-halsomal/stark-fokus-mental-styrka.astro` — seo: sharpen meta description for stark-fokus page | measure after: 2026-08-14
<!-- hash:b75fface6f48ce49f7da6b0203c40eac84272a66 -->
- `src/pages/symtom/huvudvark/spanningshuvudvark-stresshuvudvark.astro` — seo: broaden meta description for spanningshuvudvark page | measure after: 2026-08-14
<!-- hash:a24ea1f3354c3b2fd37e512ecc6c18e5ddd52db1 -->
- `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro` — content: fix imageAlt and tighten CTA copy on minska-stress page | measure after: 2026-08-14
<!-- hash:b37c1ed6983d3bfef425142388cee8bd3122820e -->
- `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro` — content: remove redundant methods section paragraph on minska-stress page | measure after: 2026-08-14
<!-- hash:3c87373af994debb86909a6a6589b3df5ec0ef8c -->
- `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro` — seo: refine minska-stress copy — tone, CTA, meta, H1, H2 (GSC #1 iteration 2) | measure after: 2026-08-14

## 2026-07-30
<!-- hash:72ad60fcc7691088c1152627a86400bfb11fa42c -->
- `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro` — Update spanningshuvudvark and minska-stress pages | measure after: 2026-08-13
- `src/pages/symtom/huvudvark/spanningshuvudvark-stresshuvudvark.astro` — Update spanningshuvudvark and minska-stress pages | measure after: 2026-08-13
<!-- hash:2f01af124eb07e75fc8510975cabec23a55a8793 -->
- `src/pages/na-dina-halsomal/stark-fokus-mental-styrka.astro` — seo: rewrite title/meta for mental fokus CTR (GSC #3) | measure after: 2026-08-13
<!-- hash:d76266279bea5bd0a17ea8ed36743dc82f5f20a2 -->
- `src/pages/na-dina-halsomal/minska-stress-hitta-inre-lugn.astro` — seo: optimize minska-stress page for 'stresshantering nyköping' query | measure after: 2026-08-13
<!-- hash:b37f8b08c618854e12f6fa98b8ef1e2886c50656 -->
- `src/content/artiklar/massage-nykoping-tui-na-tcm.md` — content: remove artiklar that cannibalize existing pillar pages | measure after: 2026-08-13
- `src/content/artiklar/nacksparr-behandling-tui-na-tcm.md` — content: remove artiklar that cannibalize existing pillar pages | measure after: 2026-08-13
- `src/content/artiklar/qigong-tcm-halsa-effekter.md` — content: remove artiklar that cannibalize existing pillar pages | measure after: 2026-08-13
- `src/content/artiklar/tui-na-massage-terapeutisk-massage.md` — content: remove artiklar that cannibalize existing pillar pages | measure after: 2026-08-13
<!-- hash:b11cc9e7da93767409c5c063849826fcf282acbf -->
- `README.md` — chore: update README and astro.config | measure after: 2026-08-13
<!-- hash:138c1192acd3984bc093e3f9f7f8929e17c4b185 -->
- `src/pages/404.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/behandling/oljemassage.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/for-foretag/samarbeten-halsoforetag.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/friskvardsbidrag.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/index.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/kontakt.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/om-oss.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
- `src/pages/presentkort.astro` — content: rename TuiNa → Medicinsk Kinesisk Massage on site-wide pages | measure after: 2026-08-13
<!-- WORK-LOG-END -->
