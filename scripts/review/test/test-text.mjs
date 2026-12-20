#!/usr/bin/env node
// Proves the text marking on pages whose changes are known exactly (scripts/review/test/site/):
//   node scripts/review/test/test-text.mjs
// Serves the fixture on localhost, runs the real capture on two cards and checks what they report:
// 1. before/after: one reused paragraph (not reported), one changed word, one added and one removed sentence.
// 2. a new page against the fixture's "live site": only sentences that aren't on it word for word are new
//    (a re-cased sentence and a sentence that is only hidden on the live site count as new; quote style
//    and text behind a fold-out don't).
// 3. before/after: a block of digits only (a phone number) that changed, new opening hours, and a
//    changed answer inside a closed fold-out are all listed, also when it was in a script accordion
//    before; an answer that only moved from a script accordion, or from a hidden block, into a fold-out,
//    word for word and whole, is not (a short answer that is only part of an old hidden block is).
// 4. a new page: a word pair in a block with another new sentence keeps the block "new" (the pair shown
//    beside it); a pair that is its block's only change becomes a word diff; digits-only text and text in
//    a closed fold-out are new. Exit code 1 if anything differs.

import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(HERE, 'site');
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(SITE, path.normalize(p));
  if (!file.startsWith(SITE)) return res.writeHead(403).end();
  try {
    let body = await fs.readFile(file, 'utf8');
    body = body.replaceAll('BASE', `http://localhost:${server.address().port}`);
    res.writeHead(200, { 'content-type': file.endsWith('.xml') ? 'application/xml' : 'text/html; charset=utf-8' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://localhost:${server.address().port}`;
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'review-test-'));
const manifest = path.join(tmp, 'test.mjs');
await fs.writeFile(manifest, `export default { id: 'text-test', title: 'test', before: ${JSON.stringify(base)},
  groups: [{ id: 'g', title: 'g', after: ${JSON.stringify(base)} }],
  cards: [
    { id: 'diff', group: 'g', kind: 'change', title: 'diff', shots: [{ label: 'x', path: '/after/', beforePath: '/before/', selector: '#s', pad: 10 }] },
    { id: 'new', group: 'g', kind: 'new', title: 'new', shots: [{ label: 'x', path: '/new/', beforePath: null, selector: '#s', pad: 10 }] },
    { id: 'diff2', group: 'g', kind: 'change', title: 'diff2', shots: [{ label: 'x', path: '/after2/', beforePath: '/before2/', selector: '#s', pad: 10 }] },
    { id: 'cases', group: 'g', kind: 'new', title: 'cases', shots: [{ label: 'x', path: '/cases/', beforePath: null, selector: '#s', pad: 10 }],
      text: [{ before: 'Torget', after: 'Stationen', note: 'p1' }, { before: 'alla dagar', after: 'vardagar', note: 'p2' }] },
  ] };\n`);

let ok = true;
const check = (name, got, want) => {
  const pass = JSON.stringify(got) === JSON.stringify(want);
  ok &&= pass;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${pass ? '' : `\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`}`);
};
try {
  // Async, so this process's server keeps answering while the capture runs.
  await promisify(execFile)('node', [path.join(HERE, '..', 'capture.mjs'), manifest, '--out', tmp], {
    env: { ...process.env, NODE_USE_ENV_PROXY: '', NO_PROXY: 'localhost,127.0.0.1' },
  }).catch(() => {}); // the page build complains that the real batches aren't in this folder; the test batch is
  const data = JSON.parse(await fs.readFile(path.join(tmp, 'batches', 'text-test.json'), 'utf8'));
  const card = (id) => data.cards.find((c) => c.id === id);
  const items = (id) => card(id).items.map((i) => [i.op, i.before ?? null, i.after ?? null]);
  check('before/after: changed word, added and removed sentence; reused paragraph not listed', items('diff'), [
    ['changed', 'Behandlingen tar cirka en timme.', 'Behandlingen tar ungefär en timme.'],
    ['added', null, 'Nu kan du också boka tid på kvällen.'],
    ['removed', 'Den här meningen tas bort helt.', null],
  ]);
  const newParts = card('new').allText.flatMap((b) => b.parts.map((p) => [p.t, p.new ? 'new' : 'reused']));
  check('new page: each sentence new or reused', newParts, [
    ['Vi tar emot dig i en lugn miljö mitt i stan.', 'reused'],
    ['Parkering finns på gården.', 'reused'],
    ['Ring oss gärna idag.', 'new'], // one word added
    ['Helt ny mening om Gnesta.', 'new'],
    ['vi tar emot dig i en lugn miljö mitt i stan.', 'new'], // re-cased: a change, so new
    ['Kunderna säger "lugnt och tryggt".', 'reused'], // only the quote style differs
    ['Svaret står här.', 'reused'], // behind a fold-out on the live page
    ['Dold text på live.', 'new'], // hidden on the live page, so visitors never saw it there
  ]);
  check('new page: counts', card('new').textCount, { new: 4, reused: 4 });
  check('new page: listed items are exactly the blocks with new text', card('new').items.map((i) => i.after), [
    'Ring oss gärna idag.', 'Helt ny mening om Gnesta.', 'vi tar emot dig i en lugn miljö mitt i stan.', 'Dold text på live.',
  ]);
  check('digits only, opening hours, closed fold-out: listed', card('diff2').items.map((i) => [i.op, i.before ?? null, i.after ?? null, !!i.fold]), [
    ['changed', '070-581 40 98', '070-581 40 99', false],
    ['added', null, '09–20', false],
    ['changed', 'Svaret med Stor Bokstav här.', 'Svaret med stor bokstav här.', true], // was in a script accordion
    ['changed', 'Cirka en timme.', 'Ungefär en timme.', true],
    ['added', null, 'Parkering?', false],
    ['added', null, 'Ja', true], // only part of a hidden block before ("Ja, vi har …"): a change
    ['added', null, 'Visa mer', false], // its answer was a whole hidden block before, word for word: not listed
  ]);
  check('new page: pairs, digits only, closed fold-out', card('cases').items.map((i) => [i.op, i.before ?? null, i.after ?? null, i.pair ?? null, !!i.fold, i.note ?? null]), [
    ['new', null, 'Bussen stannar vid Stationen. En helt ny mening här.', { before: 'Torget', after: 'Stationen' }, false, 'p1'],
    ['changed', 'Öppet alla dagar.', 'Öppet vardagar.', null, false, 'p2'],
    ['new', null, '09–20', null, false, null],
    ['new', null, 'Ett helt nytt svar.', null, true, null],
  ]);
  check('new page with cases: counts (text behind a live accordion is reused)', card('cases').textCount, { new: 5, reused: 2 }); // "Fråga" (twice, listed once) and the accordion answer
} finally {
  server.close();
  await fs.rm(tmp, { recursive: true, force: true });
}
console.log(ok ? '\nAll text checks passed.' : '\nSome text checks FAILED.');
process.exit(ok ? 0 : 1);
