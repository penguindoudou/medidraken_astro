# Growth: decisions

Goal and way of working: `CLAUDE.md`.

## Waiting for Simon (most important first)

Nothing right now. Open items reach Simon on the review page.

## Decided (with how to undo)

- **Nyköping "how to get here"** (2026-12-20, from `plans/seo/nykoping-access-and-areas.md`): the stops PR #3 names are right; it gets four fixes (Behmbrogatan, "vissa bussar" from Gnesta/Trosa, the Stockholmsvägen Maps link, Gnesta's Frejaskolan stop). Residential areas: no separate list (keyword-stuffing risk, no search demand). Instead about six areas go into the existing "Hållplatser närmare mottagningen" fold, each tied to its stop and city line. City lines 1–3 are named (same lines since 2019); regional line numbers stay out. Simon sees it on the review page with PR #3. Undo: edit the three stop texts.
- **Town structure kept** (2026-12-19): general page + `/<town>/…` pages + town hubs, as in `plans/seo/local-seo-plan.md`. Built vertically: akupunktur fully, then massage, then oljemassage, then symptom pages.
- **Symptom × town pages** only where Search Console shows town demand for that symptom, and only with real local content. Symptom pages first get the Nyköping-first treatment (local-seo-plan T2). Why: about 66 near-identical pages risk Google's doorway-page policy, and demand is tiny today.
- **"Hur fungerar akupunktur?" fold-out stays on town pages**, but its text loads when opened instead of being in the page's HTML. The visitor gets the same experience, and Google doesn't see four copies of the same long section. Undo: render it inline again.
- **Preview hosts are noindex**: every host except www.medidraken.com sends `X-Robots-Tag: noindex`. Previews are per-branch preview URLs, not `medidraken.simonsaysautomate.workers.dev`, which always serves the production version.
- **Homepage title** becomes descriptive (towns as a list, not "akupunktur i Nyköping", per `plans/seo/cannibalization-playbook.md`). Undo: one line in `src/pages/index.astro`.
- **No review gating.** The review request goes to every client the same way, not only to those who score high. Google's review policy forbids selectively soliciting positive reviews (reviews removed, risk to the profile). We win on timing and ease instead.
- **Bokadirekt: not now** (paid listings aren't planned). Raise it again only if the data shows it's clearly worth it.
- **`main` is protected** (Simon, 2026-12-19): GitHub ruleset "Protect main" lets only the repo admin update `main` (no deletion, no force push). Pushes from this PC run as Simon and still work; cloud sessions and GitHub apps push branches and open PRs. Undo: delete the ruleset in the repo's Settings → Rules.
- **Design direction approved** (Simon, 2026-12-20: "it actually looks better"). The akupunktur pages go first. The rest of the site follows page by page, each through review. Readable text is a rule: on phones, body text at least 16 px, small text at least 14 px, line height at least 1.5, and grey text at WCAG AA contrast. Undo: per page, revert its PR.
- **Booking button: "Boka tid" plus the phone number** (Simon, 2026-12-20). The extra call to action and the bullet points stay.
- **Photos: keep the current ones** (Simon, 2026-12-20). Swap in entrance photos for Gnesta and Oxelösund, or a new photo of Linnéa, when they exist.
- **Opening hours stay "usually every day 09–20, flexible"** (Simon, 2026-12-20): there are no fixed hours; times are by arrangement. The site says this consistently: the kontakt page, private lessons, the town pages and the schema (Mon–Sun 09:00–20:00). Keep any new page in line with `HOURS_TEXT` in `src/data/locations.ts`. The three Google Business Profiles match it: every day 09–20, same address and phone (checked 2026-12-20).
- **Hub pages get a visually hidden H1** (2026-12-19, technical audit): `/kurser/`, `/for-foretag/` and `/upplevelser/` open with image cards, so their H1 is `sr-only`. Undo: delete the `<h1 class="sr-only">` line in each file. A visible heading can replace it when those hubs are redesigned.
- **Alpine.js loads with `defer`, pinned to 3.17.6** (2026-12-19, technical audit). Undo: one line in `src/components/Header.astro`. When upgrading, change the version number there.
- **Old symptom slugs 301 to the current pages** (2026-12-19, technical audit), in `astro.config.mjs`. Undo: delete those lines.
