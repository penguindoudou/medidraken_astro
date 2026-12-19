# Growth: decisions

Goal and way of working: `CLAUDE.md`.

## Waiting for Simon (most important first)

1. **Design direction.** The new look is shown first on the akupunktur pages (general + towns). The rest of the site follows only after Simon approves it (redoing a site-wide design is costly).

## Decided (with how to undo)

- **Town structure kept** (2026-12-19): general page + `/<town>/…` pages + town hubs, as in `plans/seo/local-seo-plan.md`. Built vertically: akupunktur fully, then massage, then oljemassage, then symptom pages.
- **Symptom × town pages** only where Search Console shows town demand for that symptom, and only with real local content. Symptom pages first get the Nyköping-first treatment (local-seo-plan T2). Why: about 66 near-identical pages risk Google's doorway-page policy, and demand is tiny today.
- **"Hur fungerar akupunktur?" fold-out stays on town pages**, but its text loads when opened instead of being in the page's HTML. The visitor gets the same experience, and Google doesn't see four copies of the same long section. Undo: render it inline again.
- **Preview hosts are noindex**: every host except www.medidraken.com sends `X-Robots-Tag: noindex`. Previews are per-branch preview URLs, not `medidraken.simonsaysautomate.workers.dev`, which always serves the production version.
- **Homepage title** becomes descriptive (towns as a list, not "akupunktur i Nyköping", per `plans/seo/cannibalization-playbook.md`). Undo: one line in `src/pages/index.astro`.
- **No review gating.** The review request goes to every client the same way, not only to those who score high. Google's review policy forbids selectively soliciting positive reviews (reviews removed, risk to the profile). We win on timing and ease instead.
- **Bokadirekt: not now** (paid listings aren't planned). Raise it again only if the data shows it's clearly worth it.
- **`main` is protected** (Simon, 2026-12-19): GitHub ruleset "Protect main" lets only the repo admin update `main` (no deletion, no force push). Pushes from this PC run as Simon and still work; cloud sessions and GitHub apps push branches and open PRs. Undo: delete the ruleset in the repo's Settings → Rules.
- **Review short links** (2026-12-19): `/omdome/<town>/` are 302 redirects to each clinic's Google write-review form (place IDs in `src/data/reviews.ts`), printed as QR codes and sent by SMS. 302, not 301, so they can be repointed without browsers caching the old target; noindex via `public/_headers`. Undo: remove the entries in `astro.config.mjs` (the printed cards then 404, so repoint rather than remove).
- **Lead counting in Workers Analytics Engine** (2026-12-19): form sends (sent / possible spam / stopped spam) and phone and email clicks, per page and town, in dataset `medidraken_leads`; `npm run leads` prints 30 days for www.medidraken.com only (previews share the dataset; each row stores its host, `LEADS_HOST=all` shows every host). No cookies, IPs or form content; free on the Workers free plan; 90 days kept. Read with an API token `CLOUDFLARE_LEADS_TOKEN` (Account Analytics: Read). Undo: remove the `analytics_engine_datasets` binding in `wrangler.jsonc` (writes then do nothing) and `LeadClicks` from `Footer.astro`.
