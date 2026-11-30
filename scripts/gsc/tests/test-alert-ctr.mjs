/**
 * test-alert-ctr.mjs
 *
 * Standalone test for the intersection-based CTR check (lib/ctr-drop.js) that alert.js runs.
 * Runs without any test framework — just node.
 *
 * Scenarios tested:
 *   1. No false positive when CTR drop is caused solely by new queries appearing
 *   2. Alert fires correctly when existing queries collectively lose CTR
 *   3. sharedCount in the alert object matches the actual intersection size
 *   4. CTR_MIN_IMPRESSIONS guard is evaluated against shared-query totals
 */

import { rollUpByQuery } from '../lib/snapshot.js';
import { siteCtrDrop } from '../lib/ctr-drop.js';

function checkCtr(beforeRows, afterRows) {
  return siteCtrDrop(rollUpByQuery(beforeRows), rollUpByQuery(afterRows));
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function row(query, clicks, impressions, position = 5) {
  return { keys: [query, 'https://www.medidraken.se/'], clicks, impressions, position, ctr: clicks / impressions };
}

let passed = 0;
let failed = 0;

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅  ${label}`);
    passed++;
  } else {
    console.log(`  ❌  ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

// ─── Scenario 1: New queries appear → should NOT fire ────────────────────────
// Existing queries: stable CTR ~5 %
// New queries in "after": 300 impressions at 0 % CTR
// Counted in the aggregate, they would pull CTR below the threshold.

console.log('\nScenario 1: new queries in "after" — no false positive');

{
  const sharedRows = Array.from({ length: 20 }, (_, i) =>
    row(`query-shared-${i}`, 30, 600) // 5 % CTR each
  );

  const beforeRows = [...sharedRows];
  const afterRows  = [
    ...sharedRows,
    // 5 brand-new queries, 300 impressions total, 0 clicks → 0 % CTR
    ...Array.from({ length: 5 }, (_, i) =>
      row(`query-new-${i}`, 0, 60)
    ),
  ];

  const result = checkCtr(beforeRows, afterRows);
  assert('alert does not fire', !result.fired,
    `fired with ${result.ctrDropPct?.toFixed(1)}% drop`);
  assert('sharedCount = 20', result.sharedCount === 20,
    `got ${result.sharedCount}`);
}

// ─── Scenario 2: Existing queries lose CTR → SHOULD fire ─────────────────────

console.log('\nScenario 2: existing queries lose CTR — alert should fire');

{
  const beforeRows = Array.from({ length: 20 }, (_, i) =>
    row(`query-${i}`, 30, 600) // 5 % CTR
  );
  const afterRows = Array.from({ length: 20 }, (_, i) =>
    row(`query-${i}`, 15, 600) // 2.5 % CTR → 50 % relative drop
  );

  const result = checkCtr(beforeRows, afterRows);
  assert('alert fires', result.fired,
    'expected to fire but did not');
  assert('sharedCount = 20', result.sharedCount === 20,
    `got ${result.sharedCount}`);
  assert('ctrDropPct ≈ 50 %', Math.abs(result.ctrDropPct - 50) < 0.1,
    `got ${result.ctrDropPct?.toFixed(2)}%`);
}

// ─── Scenario 3: Mixed — new queries + real CTR drop ─────────────────────────
// Real CTR loss on shared queries should still fire even with new queries present.

console.log('\nScenario 3: new queries present AND existing queries lose CTR — alert fires');

{
  const beforeRows = Array.from({ length: 20 }, (_, i) =>
    row(`query-${i}`, 30, 600) // 5 % CTR
  );
  const afterRows = [
    ...Array.from({ length: 20 }, (_, i) =>
      row(`query-${i}`, 15, 600) // 2.5 % CTR on shared
    ),
    ...Array.from({ length: 10 }, (_, i) =>
      row(`query-new-${i}`, 0, 100) // new queries at 0 %
    ),
  ];

  const result = checkCtr(beforeRows, afterRows);
  assert('alert fires', result.fired);
  assert('sharedCount = 20 (new queries excluded)', result.sharedCount === 20,
    `got ${result.sharedCount}`);
}

// ─── Scenario 4: CTR_MIN_IMPRESSIONS guard — shared totals below floor ────────

console.log('\nScenario 4: shared impressions below CTR_MIN_IMPRESSIONS floor — no alert');

{
  // Only 2 shared queries, low impressions each
  const beforeRows = [row('q1', 5, 100), row('q2', 5, 100)];
  const afterRows  = [row('q1', 0, 100), row('q2', 0, 100),
                      // new queries must not count toward the impressions floor
                      ...Array.from({ length: 50 }, (_, i) => row(`new-${i}`, 0, 20))];

  const result = checkCtr(beforeRows, afterRows);
  assert('alert does not fire (shared imp = 200, below 500 floor)', !result.fired);
  assert('sharedCount = 2', result.sharedCount === 2,
    `got ${result.sharedCount}`);
}

// ─── Result ───────────────────────────────────────────────────────────────────

console.log(`\n${passed + failed} assertions — ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
