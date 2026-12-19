# Review page tooling

Builds the page where Simon goes through a batch of changes: each change is a card with
before/after screenshots or a short recording, a one-line why, and Accept / Reject (or one-tap
answers to a question) plus a comment. His answers are saved in the artifact's db, where the main
session reads them.

## Run it

```bash
free -h   # this PC is weak: one Chrome at a time, nothing else heavy running
npm run review:capture -- scripts/review/manifests/<batch>.mjs
```

It writes `_review/review-page/<batch>/` (git-ignored): `index.html` (the page, copied from
`page/index.html`), `data.json` and `img/*.webp`. Re-capture some cards only with
`--only card-id,card-id` (the rest are kept). Needs system Chrome (or `CHROME=/path`) and Python
Pillow for recordings; no npm packages. About 15 s per screenshot pair on this PC.

Publish that folder with the claude-artifacts `publish_files` tool: every file in it, served at the
same relative path (`index.html`, `data.json`, `img/…`). A new artifact then needs
`declare_capabilities` once with
`{ "db": { "rules": [{ "path": "", "read": "view", "write": "admin" }] } }` (only Simon as owner,
and editors, can save answers). For a new batch, republish into the same artifact
(`mode: "replace"`, so old images go) or make a new one.

## Read Simon's answers

The 19 Dec batch lives in artifact `36bf2aaf-5ed2-47d6-a3ae-a672a3667465`
(https://claude.ai/artifact/7m6ree8U4joXfw2W6vbNz8).

`db_query` with the artifact's slug, collection `decisions`, `where: {"batch": "<batch id>"}`.
One document per card, id `<batch>--<card id>`:
`{ batch, card, n, title, group, kind, choice, choiceLabel, comment, at }`. `choice` is `accept`,
`reject`, one of the card's option ids, or null (undecided again).

When Simon taps Done on the summary, `db_get` path `reviews/<batch id>` returns
`{ batch, done, at, total, decided, rejected, undecided }`; `done: false` means he reopened it. If the db was unreachable, the
page keeps answers in his browser, sends them once it connects, and offers "Copy all answers as text".

## Manifest

One `.mjs` per batch in `manifests/`, default-exporting:

- `id` (batch id, also the db key prefix: never reuse one), `title`, `intro`, `before` (base URL
  of "before", normally `https://www.medidraken.com`).
- `hideInShots`: CSS selectors hidden in still shots (not in recordings), e.g. fixed bars.
- `groups`: `{ id, title, pr, after, intro, before? }`, one per PR. `after` is the preview base URL.
- `cards`, in the order Simon sees them (most important first, open questions at the top):
  - `id` (stable: answers are saved under it), `group`, `kind`: `question` | `change` | `new`
    (new page, after only) | `wording` (Simon's own text) | `fix` (routine and not visible: headers,
    links, schema). The page shows `fix` cards as one compact "Routine technical fixes" card with
    Accept all; every other kind is under "Needs your eye".
  - `impact`: `seo` | `conversion` | `look` | `fix` (a tag on the card); `wording: true` tags a card
    that changes Simon's own text.
  - `files`: paths changed in the PR; each becomes a link to that file's diff
    (`<pr>/files#diff-<sha256 of the path>`). Without files the card links to the PR's file list.
  - `title` (one line), `why` (one or two plain sentences), `detail` (optional), `link` (path on the
    preview, with `#anchor`), `links` (extra `{label, url}` buttons).
  - `options` for questions: `{ id, label, rec }`; `rec: true` marks the recommendation. Other
    kinds get Accept / Reject.
  - `shots`: `{ label, path, beforePath?, viewport: 'mobile'|'desktop', note?, steps?, <crop> }`.
    `beforePath: null` = after only. `mark: [{selector, text?, nth?, all?}]` outlines what changed in
    pink (per side too, e.g. `after: { mark: [...] }`); skip it when the change is the whole crop. Crop: `selector` (+ `text` to pick the match containing that
    text, `nth`), `pad`, `extend` (px below the element), `maxHeight`, `offsetY`; or `fold: true`
    (the first screen); or `y` + `height`. Per-side overrides go in `before: {…}` / `after: {…}`
    (e.g. a different selector on the live site). With `text`, the deepest element containing it
    matches, so `{ selector: '#boka *', text: 'Ge bort' }` finds that exact line.
  - `anims` (recordings, after side only): `{ label, path, viewport, width?, ms?, steps }`. A step
    may take a frame (`frame: true`) or several (`frames: n, every: ms`) after it runs.
  - `steps` (shots and anims): `{ scrollTo: px | {selector,text,offset}, smooth }`,
    `{ scrollBy: px, smooth }`, `{ click | hover | tap: {selector,text} }`, `{ eval: 'js' }`,
    `{ wait: ms }` before and `{ after: ms }` after.
  - `text`: wording pairs `{ before, after, note? }`, shown as a word diff (old struck through in red,
    new in green). Pair them with a shot whose `mark` outlines the same text.
  - `evidence`: `{ label, before: probe, after: probe }`. Probes: `{ text }` (literal),
    `{ type: 'status', url }` (follows redirects), `{ type: 'headers', url, headers: [...] }`
    (no redirect following, so a 302 shows its `location`), `{ type: 'regex', url, pattern, max,
    raw }` (first group of each match in the HTML), `{ type: 'jsonld', url }` (schema types),
    `{ type: 'eval', url, js, viewport }` (in Chrome). `url` is a path on that side's base (set
    `side: 'before'` for the live site) or a full URL. `method`, `reqHeaders`, `body` for a POST.

Merge trivial items into one card where that reads better, but keep each card a change Simon can
reject on its own.
