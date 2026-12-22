# Medidraken

The live website of Medidraken: Traditional Chinese Medicine (TCM) with akupunktur, medicinsk kinesisk massage, oljemassage, and tai chi/qigong courses, at three clinics in Nyköping, Gnesta and Oxelösund. Astro on a Cloudflare Worker. **A push to `main` deploys medidraken.com.**

**Goal** (Simon, 19 Dec 2026): more high-paying treatment clients who stay long term. SEO first, then design and UX. Prices never appear in anything public: not on the site, nor in the repo, PRs, commit messages or session briefs (Simon, 19 Dec). Decisions in force, each with how to undo it: `plans/growth/decisions.md`. To-dos per person: `plans/growth/todos.md`. Town pages: `plans/seo/local-seo-plan.md`.

## How we work

Adapted from Simon's `recorder/CLAUDE.md`. The main difference: this is a live business, so Simon approves what goes live.
- **The main session** plans, delegates and decides with Simon. Building, fixing and reviewing run in other sessions, each with a brief: the plan, "Done when" and "How to check". Heavy work goes to cloud sessions, always started in the cloud environment `medidraken` (full network). The account default, "Default", blocks the sites a session needs, and the session then stops to ask Simon. If naming `medidraken` fails, retry later; never fall back to "Default" (Simon, 20 Dec). This PC is weak and shared with Simon's other work (3.7 GB RAM in WSL, C: nearly full): before a build, dev server or browser, check `free -h`, and run one heavy thing at a time. Be sparing with disk, RAM and compute (Simon, 19 Dec): no whole-disk scans. Clean up only what is safe to lose: build output (`dist/`, `.cache/`) any time; a worktree once its branch is merged or fully on GitHub; review captures once the review page holding them is published. A session's own working folders (its worktree, `_review/`, notes) stay until its PR is merged, even if they look like copies. Never delete anything Simon still has to review, or work that exists only locally.
- **Decide or ask.** Two-way doors (cheap to undo) are Claude's to decide, logged in `decisions.md` with how to undo them. Ask Simon, with a recommendation, only at a one-way door where you're less than about 90% sure what he'd pick, or where it's his taste (design direction). Only the work behind that question waits; keep everything else moving without him. Put his questions in order of importance and make each easy to answer.
- **Nothing reaches `main` before Simon has approved it on a preview.** Each batch: branch → preview URL → draft PR. The PR has a numbered list of changes (what, where, why), a separate list of changes to Simon's own wording (exact place and why), and the decisions made (how to undo each). Simon answers by number. Number list items as "item 2", never "#2": on merge, GitHub closes PR 2 for "Fixes #2" in a PR body or commit (it closed two open PRs on 20 Dec). Merge = deploy. Rollback: `git revert` the merge, or `npx wrangler rollback` for an instant one. Docs-only commits (`plans/`, `CLAUDE.md`) may go straight to `main`; they redeploy an identical site, because Tailwind scans only `src/` (`source("..")` in `src/styles/global.css`). So may tooling (Simon, 19 Dec): changes only under `scripts/` and `plans/`, plus new entries in `package.json` "scripts". This needs a fresh review session to pass it, and that reviewer must confirm the built site is byte-identical to `main`'s, without a local build: the branch preview's pages match production's, stylesheet file name included (only the host and `/kontakt/`'s per-load timestamp differ). Anything else goes through Simon.
- **Claude reviews all work, and nobody signs off their own.** A fresh review session checks each batch against its brief and `decisions.md`, and fixes small findings itself, before Simon sees anything. Simon then reviews the batch on a review page (before/after per change, accept/reject/comment; how to build it and read his answers: `scripts/review/README.md`), with only what needs his eye in "Needs your eye".
- **Models and effort:** Opus everywhere. High for the main session (planning, delegating, decision help) and for complex or creative work (design). Medium for building, reviews, fix checks and standard work. Low for purely mechanical jobs.
- **Copy:** keep the tone of voice and the services. Clearer, more natural Swedish is welcome.
- **Reuse, don't redo:** save research once as a short note with its sources under `plans/`, and search again only if it looks stale.
- **Findings:** fix what is clearly unwanted and cheap; put big or taste questions in `decisions.md`.
- **Text written for a model** (this file, plans, briefs) holds only what changes how that model works.

## Facts a session needs (cloud sessions have no local memory)

- **The repo is public** (Simon, 19 Dec): it stays public because on GitHub Free the `main` ruleset only works on public repos. Never commit secrets, personal data or internal business notes (the owners' private life, what they will pay for, client details). Those go in `private/` (local only, excluded in `.git/info/exclude`). Write any rule that sessions need neutrally in public files.

- Every `<Image>` gets `quality`: without it Cloudflare serves about 8× the bytes.
- Orange text stays brand orange `#E89215` (Simon rejected a darker ochre).
- Per-town copy rules (stairs in Nyköping, Gnesta trains, what not to mention): `local-seo-plan.md` P0.2/P0.2b.
- `npm run build` takes about 10 min (image processing) and needs `PUBLIC_COURSES_SHEET_URL`.
- Preview: `npx wrangler versions upload --preview-alias <name>`, or Cloudflare's branch builds. Never run `wrangler versions deploy` without Simon's OK.
- Leads come from the contact forms, which post to a Telegram group (`src/lib/form-guard.ts`).
- `npm run gsc:*` uses local credentials (`.env`), so it runs locally only.

## Simon's overview page

GitHub is the one source of truth, for local and cloud sessions alike: never finish with work that is only local; push it to its branch. When `plans/growth/todos.md` changes, a PR opens or merges, or you have acted on his review answers, end by updating this project's part of his private overview page, and another project's only if your work changed it: "Other projects" in `tools/review/README.md` of his recorder repo (`penguindoudou/meeting-recorder`, private), project `medidraken`. If you cannot reach that repo (try `add_repo` first), say so in one line and go on.
