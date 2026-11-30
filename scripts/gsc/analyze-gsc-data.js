import path from 'node:path';
import { loadSnapshot, findLatestSnapshot } from './lib/snapshot.js';

const targetFile = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : findLatestSnapshot();

console.log(`\nAnalyzing: ${path.basename(targetFile)}\n`);

const results = loadSnapshot(targetFile);

// Sort by opportunity score desc, then impressions desc as tiebreaker
results.sort((a, b) => b.oppScore - a.oppScore || b.impressions - a.impressions);

// ---------------------------------------------------------------------------
// Print ranked table
// ---------------------------------------------------------------------------
const W = { rank: 4, query: 36, tag: 16, opp: 5, imp: 6, clicks: 7, pos: 7, ctr: 8, gap: 7 };

const header =
  'Rank'.padEnd(W.rank)   + ' ' +
  'Query'.padEnd(W.query) + ' ' +
  'Tag'.padEnd(W.tag)     + ' ' +
  'Opp'.padStart(W.opp)   + ' ' +
  'Imp'.padStart(W.imp)   + ' ' +
  'Clicks'.padStart(W.clicks) + ' ' +
  'AvgPos'.padStart(W.pos)    + ' ' +
  'CTR%'.padStart(W.ctr)      + ' ' +
  'Gap%'.padStart(W.gap);

const separator = '─'.repeat(header.length);

console.log(header);
console.log(separator);

results.forEach((r, i) => {
  const ctrPct    = (r.actualCtr * 100).toFixed(1) + '%';
  const expPct    = (r.expCtr    * 100).toFixed(1) + '%';
  const gapSign   = r.ctrGap >= 0 ? '+' : '';
  const gapPct    = gapSign + (r.ctrGap * 100).toFixed(0) + '%';
  const canniFlag = r.pages.length > 1 ? ' ⚠' : '  ';

  const tagStr    = r.tag.padEnd(W.tag);

  const line =
    `${i + 1}.`.padEnd(W.rank)                      + ' ' +
    r.query.slice(0, W.query).padEnd(W.query)        + ' ' +
    tagStr                                            + ' ' +
    String(r.oppScore).padStart(W.opp)               + ' ' +
    String(r.impressions).padStart(W.imp)             + ' ' +
    String(r.clicks).padStart(W.clicks)               + ' ' +
    String(r.avgPosition).padStart(W.pos)             + ' ' +
    `${ctrPct}(${expPct})`.padStart(W.ctr + 6)       + ' ' +
    gapPct.padStart(W.gap)                            + canniFlag;

  console.log(line);

  if (r.pages.length > 1) {
    r.pages.forEach(p => console.log(`       → ${p}`));
  }
});

// ---------------------------------------------------------------------------
// Tier summary
// ---------------------------------------------------------------------------
const tagGroups = {};
for (const r of results) {
  if (!tagGroups[r.tag]) tagGroups[r.tag] = { count: 0, totalOpp: 0, totalImp: 0 };
  tagGroups[r.tag].count++;
  tagGroups[r.tag].totalOpp += r.oppScore;
  tagGroups[r.tag].totalImp += r.impressions;
}

const totalImp    = results.reduce((s, r) => s + r.impressions, 0);
const totalClicks = results.reduce((s, r) => s + r.clicks, 0);
const totalOpp    = results.reduce((s, r) => s + r.oppScore, 0);
const cannibalized = results.filter(r => r.pages.length > 1);

console.log('\n' + separator);
console.log('Tag breakdown:\n');

// Order tags by total opportunity desc
const tagOrder = Object.entries(tagGroups).sort((a, b) => b[1].totalOpp - a[1].totalOpp);

for (const [tag, g] of tagOrder) {
  const oppBar = '█'.repeat(Math.min(Math.round(g.totalOpp / Math.max(totalOpp, 1) * 20), 20));
  console.log(
    `  ${tag.padEnd(22)} ${String(g.count).padStart(3)} queries  ` +
    `opp +${String(g.totalOpp).padStart(4)} clicks  ${oppBar}`
  );
}

console.log('\n' + separator);
console.log(`Queries: ${results.length} | Impressions: ${totalImp} | Clicks: ${totalClicks} | Overall CTR: ${totalImp > 0 ? ((totalClicks / totalImp) * 100).toFixed(2) : 0}%`);
console.log(`Total opportunity: +${totalOpp} estimated clicks if CTR matches benchmark`);
console.log(`URL cannibalization (⚠): ${cannibalized.length} queries`);
