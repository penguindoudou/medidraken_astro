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
- **Bokadirekt: not now** (the owners won't pay for listings). Raise it again only if the data shows it's clearly worth it.
- **Hub pages get a visually hidden H1** (2026-12-19, technical audit): `/kurser/`, `/for-foretag/` and `/upplevelser/` open with image cards, so their H1 is `sr-only`. Undo: delete the `<h1 class="sr-only">` line in each file. A visible heading can replace it when those hubs are redesigned.
- **Alpine.js loads with `defer`, pinned to 3.17.6** (2026-12-19, technical audit). Undo: one line in `src/components/Header.astro`. When upgrading, change the version number there.
- **Old symptom slugs 301 to the current pages** (2026-12-19, technical audit), in `astro.config.mjs`. Undo: delete those lines.
