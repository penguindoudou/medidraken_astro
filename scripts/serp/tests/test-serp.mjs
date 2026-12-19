// Offline tests for the SERP tracker's parsing and diffing (no API calls, no network).
// Run: npm run serp:test

import assert from 'node:assert/strict';
import { parseOrganic, parseMaps, urlFromBreadcrumb, isGoto, isOurs, ourPositions } from '../lib/parse.js';
import { diffSnapshots, rankChange } from '../lib/diff.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`✓ ${name}`); };

test('breadcrumb → URL guess', () => {
  assert.equal(urlFromBreadcrumb('https://www.bokadirekt.se › gua-sha-massage › nykoping'), 'https://www.bokadirekt.se/gua-sha-massage/nykoping');
  assert.equal(urlFromBreadcrumb('https://www.bokadirekt.se › ... › Nyköping'), 'https://www.bokadirekt.se/Nyköping');
  assert.equal(urlFromBreadcrumb('https://www.eniro.se › Vad Nyköping'), 'https://www.eniro.se');
  assert.equal(urlFromBreadcrumb(null), null);
});

test('goto detection', () => {
  assert.ok(isGoto('https://google.com/goto?url=CAES'));
  assert.ok(isGoto('https://www.google.com/goto?url=CAES'));
  assert.ok(!isGoto('https://www.medidraken.com/'));
});

const organicResult = {
  items: [
    { type: 'organic', rank_group: 1, rank_absolute: 1, title: 'Massage Nyköping', url: 'https://google.com/goto?url=x', domain: 'google.com', breadcrumb: 'https://www.bokadirekt.se › massage › nykoping' },
    { type: 'local_pack', rank_group: 1, title: 'Medidraken Hälsans Mottagning', domain: 'www.google.com', rating: { value: 5, votes_count: 3 } },
    { type: 'people_also_ask', rank_group: 1 },
    { type: 'organic', rank_group: 2, rank_absolute: 4, title: 'Akupunktur', url: 'https://www.medidraken.com/behandling/akupunktur/', domain: 'www.medidraken.com' },
    { type: 'organic', rank_group: 21, rank_absolute: 25, title: 'Too deep', url: 'https://x.se/', domain: 'x.se' },
  ],
};

test('parseOrganic keeps top 20, pack and features; domain from breadcrumb for goto links', () => {
  const p = parseOrganic(organicResult, 20);
  assert.equal(p.organic.length, 2);
  assert.equal(p.organic[0].domain, 'bokadirekt.se');
  assert.equal(p.organic[1].domain, 'medidraken.com');
  assert.equal(p.localPack.length, 1);
  assert.equal(p.localPack[0].domain, null);
  assert.equal(p.localPack[0].votes, 3);
  assert.deepEqual(p.features.sort(), ['local_pack', 'people_also_ask']);
});

test('parseMaps and isOurs', () => {
  const m = parseMaps({ items: [
    { type: 'maps_search', rank_group: 1, title: 'LUX Massage', domain: 'lux.se', rating: { value: 4.7, votes_count: 14 } },
    { type: 'maps_search', rank_group: 2, title: 'Medidraken Hälsans Mottagning', domain: 'medidraken.com' },
  ] });
  assert.equal(m.length, 2);
  assert.ok(!isOurs(m[0]));
  assert.ok(isOurs(m[1]));
});

test('ourPositions', () => {
  const rec = { ...parseOrganic(organicResult, 20), maps: [{ rank: 5, title: 'Medidraken', domain: 'medidraken.com' }] };
  assert.deepEqual(ourPositions(rec), { organic: 2, organicUrl: 'https://www.medidraken.com/behandling/akupunktur/', pack: 1, maps: 5 });
});

test('rankChange wording', () => {
  assert.equal(rankChange(7, 4), '#7 → #4 (+3)');
  assert.equal(rankChange(4, 7), '#4 → #7 (-3)');
  assert.equal(rankChange(null, 12), '– → #12 (new)');
  assert.equal(rankChange(5, null), '#5 → – (lost)');
  assert.equal(rankChange(3, 3), null);
});

test('diffSnapshots reports our moves, top 10 churn and pack changes', () => {
  const rec = (organic, pack) => ({ keyword: 'massage nyköping', town: 'nykoping', organic, localPack: pack });
  const o = (rank, domain, url = `https://${domain}/`) => ({ rank, domain, url });
  const prev = { results: [rec([o(1, 'bokadirekt.se'), o(9, 'medidraken.com')], [{ title: 'A' }])] };
  const curr = { results: [rec([o(1, 'bokadirekt.se'), o(4, 'medidraken.com'), o(6, 'limbra.se')], [{ title: 'A' }, { title: 'B' }])] };
  const { lines, changedKeys } = diffSnapshots(prev, curr);
  assert.equal(changedKeys, 1);
  assert.match(lines[0], /organic #9 → #4 \(\+5\)/);
  assert.match(lines[0], /top 10 in: limbra\.se/);
  assert.match(lines[0], /pack now: A \| B/);
  assert.equal(diffSnapshots(curr, curr).lines.length, 0);
});

console.log(`\n${passed} tests passed.`);
