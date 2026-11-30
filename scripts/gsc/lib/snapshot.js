import fs from 'node:fs';
import path from 'node:path';
import { expectedCtr, ctrGap, opportunityScore, classifyQuery } from './classify.js';

export function normalizeUrl(url) {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

/** Rolls snapshot rows up to one entry per query, with impression-weighted position and its tier. */
export function loadSnapshot(snapshotPath) {
  const raw = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
  const byQuery = {};

  for (const row of raw) {
    const [query, url] = row.keys;
    if (!byQuery[query]) {
      byQuery[query] = { clicks: 0, impressions: 0, positions: [], pages: [] };
    }
    byQuery[query].clicks      += row.clicks;
    byQuery[query].impressions += row.impressions;
    byQuery[query].positions.push({ pos: row.position, imp: row.impressions });
    byQuery[query].pages.push(normalizeUrl(url));
  }

  return Object.entries(byQuery).map(([query, d]) => {
    const totalImpForPos = d.positions.reduce((s, p) => s + p.imp, 0);
    const weightedPos    = totalImpForPos > 0
      ? d.positions.reduce((s, p) => s + p.pos * p.imp, 0) / totalImpForPos
      : d.positions.reduce((s, p) => s + p.pos, 0) / d.positions.length;

    const avgPos    = Math.round(weightedPos * 10) / 10;
    const actualCtr = d.impressions > 0 ? d.clicks / d.impressions : 0;
    const { tag, description } = classifyQuery(avgPos, actualCtr, d.impressions);

    return {
      query,
      clicks:      d.clicks,
      impressions: d.impressions,
      avgPosition: avgPos,
      actualCtr,
      expCtr:      expectedCtr(avgPos),
      ctrGap:      ctrGap(actualCtr, avgPos),
      oppScore:    opportunityScore(d.impressions, actualCtr, avgPos),
      tag,
      description,
      pages: [...new Set(d.pages)],
    };
  });
}

export function findLatestSnapshot() {
  const dataDir = path.resolve(process.cwd(), 'plans/gsc-data');
  if (!fs.existsSync(dataDir)) {
    console.error(`GSC data directory not found: ${dataDir}`);
    process.exit(1);
  }
  const files = fs.readdirSync(dataDir)
    .filter(f => f.startsWith('gsc-keywords-') && f.endsWith('.json'))
    .sort();
  if (files.length === 0) {
    console.error('No gsc-keywords-*.json files found in plans/gsc-data/');
    process.exit(1);
  }
  return path.join(dataDir, files[files.length - 1]);
}

/** Query → { clicks, impressions, position (impression-weighted), ctr } for raw snapshot rows. */
export function rollUpByQuery(rows) {
  const byQuery = {};
  for (const row of rows) {
    const [query] = row.keys;
    if (!byQuery[query]) {
      byQuery[query] = { clicks: 0, impressions: 0, posAcc: 0, posImpAcc: 0 };
    }
    const q = byQuery[query];
    q.clicks      += row.clicks;
    q.impressions += row.impressions;
    q.posAcc      += row.position * row.impressions;
    q.posImpAcc   += row.impressions;
  }

  const result = {};
  for (const [query, d] of Object.entries(byQuery)) {
    result[query] = {
      clicks:      d.clicks,
      impressions: d.impressions,
      position:    d.posImpAcc > 0 ? d.posAcc / d.posImpAcc : 0,
      ctr:         d.impressions > 0 ? d.clicks / d.impressions : 0,
    };
  }
  return result;
}
