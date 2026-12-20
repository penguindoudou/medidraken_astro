# Review page tooling

Builds Simon's standing **"Waiting for you"** page: one bookmarked claude.ai artifact holding
everything that waits for him, in this order:

1. **Choices that hold up work**: `question` cards, Claude's pick marked, "Accept Claude's pick" for all.
2. **Site changes** to accept or reject (`change`, `new`, `wording`), grouped per PR, "Accept all" per PR.
3. **Routine technical fixes** (`fix`), one card per PR with "Accept all".
4. **Phone checks** (`phone`): things to look at on a real phone; no bulk accept.
5. **To-dos** with a done toggle, for Simon and for Linnea/Johannes, from `plans/growth/todos.md`.

Every answer saves as it is given ("Saved ✓" on the card, or a red note if it failed; answers wait
in the browser and are sent once the db is back). On a phone: swipe a card right to accept (or take
Claude's pick), left to reject; "Undo" undoes the last tap or bulk accept. On a computer: before
and after side by side, keys `A` `R` `1`–`4` `C` `F` `H` `U` `←` `→`. Answered cards fold to one
line; cards added since the last visit say "New"; the bar shows "N open · ~M min".

## Run it

```bash
free -h   # on Simon's PC: one Chrome at a time, nothing else heavy running
npm run review:capture -- scripts/review/manifests/<batch>.mjs
```

It captures that batch into `_review/board/` and rebuilds the page from `board.mjs` (which batches are
on it, in order) and the to-do list:

- `batches/<batch>.json`: that batch's cards, image paths, evidence, and the PR commit each card was
  captured from.
- `img/<batch>-*.webp`: screenshots (each under 150 KB: a bigger one is retaken at lower quality,
  then smaller), recordings, and "what changed" overlays.
- `data.json`, `index.html` (copied from `page/index.html`) and `publish.json`: the exact files the
  page uses, as `{as, path}` for `publish_files`.

Options: `--only card,card` re-captures those cards; `--all` re-captures everything; `--out dir`
writes elsewhere (in a cloud session, outside the repo). `npm run review:board` rebuilds the page
only (after to-dos changed, or to check for outdated cards). Needs Chrome (or `CHROME=/path`) and
Python with Pillow; no npm packages. In a cloud session behind the agent proxy, run node with
`NODE_USE_ENV_PROXY=1` so its fetches use the proxy. The site needs `www.medidraken.com`, the
preview hosts and `cdn.jsdelivr.net` (Alpine.js).

**Commits, reuse and outdated cards.** Each card records the PR head commit (`sha`) it was captured
from, read from the public GitHub API (`GITHUB_TOKEN` or `GH_TOKEN` raise the rate limit). A re-run
reuses a card's shots when its shot definition is unchanged and the PR's newer commits touch none of
its `files` nor a shared file (`src/styles/`, `src/layouts/`, `src/components/ui/`, `astro.config.*`,
`src/middleware.*`, `public/_headers`, `package.json`); a card with no `files` is retaken on any site
change. When the page is built, a card whose files changed since its `sha` gets `outdated` (the files):
the page says so, leaves it out of "Accept all", and doesn't count its Accept as answered. The build
prints the `--only` command that re-captures exactly those. Without GitHub (offline, limit hit)
nothing is reused and nothing is marked outdated.

**Text changes (what Simon checks first).** For every shot, `text.mjs` reads the visible text of the
whole page on both sides (one block per paragraph, heading, button or list item; hidden text such as
`sr-only` is left out, but text in a closed fold-out, `<details>` or a script accordion (`x-show`), is read and placed at it, marked "inside a
closed fold-out"; a block counts if it has a letter or a digit, so a changed phone number or opening
hours is listed) and matches it across the whole page, so text that only moved is not reported.
A fold-out block that is, whole and word for word, a hidden block on the other side only moved
between two kinds of fold-out and is not listed either; a short answer that is only part of an old
hidden block ("Ja" against "Ja, vi har …") is a change and is listed.
What is left, where it touches the shot, becomes a numbered item at the top of the card: ✏️ changed
(word diff), ➕ added (green), ➖ removed (red), 🔘 for a button. Matched blocks pair up when their words
are similar; buttons in the shot pair up by order. A new page (`beforePath: null`) is checked against
the live site instead: the visible text of every page in its sitemap, read in Chrome with every fold-out
and script accordion (`x-show`) opened (cached a day in `live-text.json` in the output folder). A sentence counts as reused only if it is
word for word one of the live site's sentences: case and punctuation count, only whitespace and quote
styles are evened out. Anything else, including text that is only hidden on the live site, is ➕ new.
When in doubt, new: nothing is hidden. The card says "N new sentences, M already on the live site", and
"Show all text" lists every block in the pictures, new in green and reused in grey, for a spot check.
`npm run review:test` proves this on fixture pages whose changes are known (`test/site/`). The same items are
outlined on the shots with their numbers (green on the after side, red on the before side). The card's
`changes` (🎨 design, 🖼 image, 🔘 button) come first, numbered 1…; a `mark` with `n` outlines one of them
in pink with that number. `text` pairs are merged into a found item when it is the same change, else
listed after them. On a new page, a pair turns a new block into a word diff only when it is the block's
one change (every new sentence holds the pair, and with the old wording back it is on the live site word
for word); otherwise the block stays new and the pair is shown under it ("Within it: …"). If the live
site can't be read, that card's text all counts as new and the run goes on (listed as a failure).
`text: false` on a shot skips its text (e.g. a photo question).

**Highlight what changed.** For each before/after shot, both sides are also captured lossless and
unmarked, and `diff-shots.py` lines up the pixel rows (so an inserted line doesn't mark everything
below it) and writes pink overlays of the differing pixels. The toggle is offered only when at least
60 % of the after shot's content rows are unchanged from the before shot (a text or button change;
a redesign keeps almost none); `diff: true | false` on a shot forces it. When the change covers less than 60 % of the shot's height, the shot opens cropped
to it, with "Whole shot" to see all of it (`crop: false` turns that off).

**Leftovers.** At start, capture.mjs deletes folders in the OS temp dir named exactly
`review-chrome-XXXXXX` or `review-frames-XXXXXX` (its own temp folders, left by an interrupted run)
that are older than 2 days, and nothing else. Ctrl-C or a kill also stops its Chrome. At the end of a
run it asks Chrome to quit and waits for it to exit before removing the profile folder.

## Publish

The page is one standing artifact (slug in the main session's notes; Simon bookmarks it). Publish
`_review/board/` with the claude-artifacts `publish_files` tool, every file in `publish.json` at its
`as` path, into that artifact with `mode: "replace"` (old images go). A new artifact needs
`declare_capabilities` once, after its first publish, with
`{ "db": { "rules": [{ "path": "", "read": "view", "write": "admin" }] } }` (only Simon as owner, and
editors, can save answers). Never commit `_review/`.

## Read Simon's answers

`db_query` with the page's slug, collection `decisions`, `where: {"batch": "<batch id>"}`. One document
per card, id `<batch>--<card id>` (the same as the old per-batch pages, so answers carry over by copying
the documents):
`{ batch, card, n, ref, title, group, kind, impact, choice, choiceLabel, reason, reasonLabel, comment, sha, outdated, at }`.

- `choice`: `accept`, `reject`, one of the card's option ids, null (unanswered again), or `chat`
  (answered in chat: `comment` holds Simon's words, `via: 'chat'`; written by Claude only from his own words).
- `reason` (Reject only, optional): `wording` | `looks` | `wrong-info` | `not-now`.
- `ref`: the PR description's numbers, e.g. `PR #3 · item 7`, so chat, PR and page agree.
- `sha`: the commit the card's shots show. If `outdated` is true, or `sha` is older than a commit that
  touched the card's files, treat an Accept as not yet given: re-capture and ask again.

`db_list` collection `todos`: `{ id, who, text, done, at }` per ticked to-do. Tick it in
`plans/growth/todos.md`; the next build drops it (only open items are shown).

When Simon taps Done, `db_get` path `reviews/<batch id>` returns
`{ batch, done, at, total, decided, rejected, undecided }` for each batch on the page; `done: false`
means he reopened it. If the db was unreachable, the page keeps answers in his browser, sends them once
it connects, and offers "Copy all answers as text".

## Manifest

`board.mjs`: `title`, `intro`, `batches` (ids of `manifests/<id>.mjs`, in page order; take a batch out
once its answers are acted on), `todos` (the public to-do file; open items under people's headings, not
"Claude", are shown).

One `.mjs` per batch in `manifests/`, default-exporting:

- `id` (batch id, also the db key prefix: never reuse one), `title`, `intro`, `before` (base URL
  of "before", normally `https://www.medidraken.com`).
- `hideInShots`: CSS selectors hidden in still shots (not in recordings), e.g. fixed bars.
- `groups`: `{ id, title, pr, after, intro, before? }`, one per PR. `after` is the preview base URL.
- `cards`, in the order Simon sees them within their section (most important first):
  - `id` (stable: answers are saved under it), `group`, `kind`: `question` | `change` | `new`
    (new page, after only) | `wording` (Simon's own text) | `fix` (routine and not visible: headers,
    links, schema) | `phone` (a check on a real phone; default answers "Looks right" / "Something is
    off").
  - `prRef`: the numbers in the PR description (`'item 7'`, `'question 2'`, `'wording list'`), shown
    as "PR #3 · item 7".
  - `blocks` (questions): what waits on the answer, shown as "Holds up: …".
  - `impact`: `seo` | `conversion` | `look` | `fix` (a tag on the card); `wording: true` tags a card
    that changes Simon's own text.
  - `files`: paths changed in the PR; each becomes a link to that file's diff
    (`<pr>/files#diff-<sha256 of the path>`), and they decide when the card is outdated. Without files
    the card links to the PR's file list.
  - `changes`: `{ type: 'design' | 'image' | 'button' | 'added' | 'removed' | 'text', text }`, every change a
    picture or diff can't name by itself, listed first and numbered 1… (see "Text changes").
  - `answered` (questions answered outside the page, in Simon's own words only):
    `{ on: 'YYYY-MM-DD', words, note? }`. The card shows "Answered in chat", counts as answered and folds;
    a tap on the page still overrides it.
  - `title` (one line), `why` (one or two plain sentences), `detail` (optional), `link` (path on the
    preview, with `#anchor`; without it the card links to its first shot's page), `links` (extra
    `{label, url}` buttons).
  - `options` for questions: `{ id, label, rec }`; `rec: true` marks Claude's pick. Other kinds get
    Accept / Reject.
  - `shots`: `{ label, path, beforePath?, viewport: 'mobile'|'desktop', note?, steps?, diff?, crop?, <crop> }`.
    `beforePath: null` = after only. Labels name the page and the device ("the hero of the akupunktur
    page (phone)"); the page adds "Screenshot:", "Before: live site" / "After: preview", a link to
    each source and its version (the PR commit and when it was taken; "as of" for the live site), and
    says so when a recording and a screenshot show the same page and version. Give a desktop shot too where the layout differs. `mark: [{selector, text?, nth?, all?, n?}]`
    outlines a design change in pink with number `n` (per side too, e.g. `after: { mark: [...] }`);
    text changes are outlined automatically. `text: false` skips the text diff. Crop:
    `selector` (+ `text` to pick the match containing that text, `nth`), `pad`, `extend` (px below the
    element), `maxHeight`, `offsetY`; or `fold: true` (the first screen); or `y` + `height`. Per-side
    overrides go in `before: {…}` / `after: {…}` (e.g. a different selector on the live site). With
    `text`, the deepest element containing it matches, so `{ selector: '#boka *', text: 'Ge bort' }`
    finds that exact line.
  - `anims` (recordings, after side only): `{ label, path, viewport, width?, ms?, hold?, steps }`. A step
    may take a frame (`frame: true`) or several (`frames: n, every: ms`) after it runs. They play at
    about half speed (`ms`, default 280 per frame) and pause on each `frame: true` key frame (`hold`,
    default 1200); the first frame shows 1.5 s and the last 3 s (Simon, 20 Dec: too fast to follow).
    Each recording has a "Try it yourself on the preview" button next to it.
  - `steps` (shots and anims): `{ scrollTo: px | {selector,text,offset}, smooth }`,
    `{ scrollBy: px, smooth }`, `{ click | hover | tap: {selector,text} }`, `{ eval: 'js' }`,
    `{ wait: ms }` before and `{ after: ms }` after.
  - `text`: wording pairs `{ before, after, note? }` for text the shots can't show (titles, meta
    descriptions, a hidden heading: `before: ''`), or to add a note to a found change. Shown as a word
    diff (old struck through in red, new in green).
  - `evidence`: `{ label, before: probe, after: probe }`. Probes: `{ text }` (literal),
    `{ type: 'status', url }` (follows redirects), `{ type: 'headers', url, headers: [...] }`
    (no redirect following, so a 302 shows its `location`), `{ type: 'regex', url, pattern, max,
    raw }` (first group of each match in the HTML), `{ type: 'jsonld', url }` (schema types),
    `{ type: 'eval', url, js, viewport }` (in Chrome). `url` is a path on that side's base (set
    `side: 'before'` for the live site) or a full URL. `method`, `reqHeaders`, `body` for a POST.

Merge trivial items into one card where that reads better, but keep each card a change Simon can
reject on its own.
