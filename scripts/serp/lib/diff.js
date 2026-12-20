// Compares two SERP snapshots and returns human-readable change lines.

import { ourPositions } from './parse.js';

export const keyOf = (rec) => `${rec.keyword} @ ${rec.town}`;

function fmt(rank) { return rank == null ? '–' : `#${rank}`; }

/** "#7 → #4 (+3)", "– → #12 (new)", "#5 → – (lost)", or null if unchanged. */
export function rankChange(before, after) {
  if (before === after) return null;
  if (before == null) return `– → ${fmt(after)} (new)`;
  if (after == null) return `${fmt(before)} → – (lost)`;
  const d = before - after;
  return `${fmt(before)} → ${fmt(after)} (${d > 0 ? '+' : ''}${d})`;
}

const top10Domains = (rec) => [...new Set((rec.organic ?? []).filter(r => r.rank <= 10).map(r => r.domain).filter(Boolean))];

/** Returns { lines: string[], changedKeys: number }. */
export function diffSnapshots(prev, curr) {
  const prevByKey = new Map(prev.results.map(r => [keyOf(r), r]));
  const lines = [];
  let changedKeys = 0;

  for (const rec of curr.results) {
    const key = keyOf(rec);
    const old = prevByKey.get(key);
    if (!old) { lines.push(`${key}: new query (no earlier data)`); continue; }
    if (rec.error || old.error) { lines.push(`${key}: not comparable (${rec.error ? 'not fetched this run' : 'not fetched last run'})`); continue; }

    const a = ourPositions(old), b = ourPositions(rec);
    const parts = [];
    const o = rankChange(a.organic, b.organic); if (o) parts.push(`organic ${o}`);
    const p = rankChange(a.pack, b.pack);       if (p) parts.push(`map pack ${p}`);
    if (rec.maps && old.maps) { const m = rankChange(a.maps, b.maps); if (m) parts.push(`maps ${m}`); }
    if (a.organicUrl && b.organicUrl && a.organicUrl !== b.organicUrl) parts.push(`our page ${a.organicUrl} → ${b.organicUrl}`);

    const before = top10Domains(old), after = top10Domains(rec);
    const inn = after.filter(d => !before.includes(d)), out = before.filter(d => !after.includes(d));
    if (inn.length) parts.push(`top 10 in: ${inn.join(', ')}`);
    if (out.length) parts.push(`top 10 out: ${out.join(', ')}`);
    const first = (r) => r.organic?.find(x => x.rank === 1)?.domain;
    if (first(old) && first(rec) && first(old) !== first(rec)) parts.push(`#1 ${first(old)} → ${first(rec)}`);

    const packNames = (r) => (r.localPack ?? []).map(x => x.title).join(' | ');
    if (packNames(old) !== packNames(rec)) parts.push(`pack now: ${packNames(rec) || '(none)'}`);

    if (parts.length) { changedKeys++; lines.push(`${key}: ${parts.join('; ')}`); }
  }
  for (const key of prevByKey.keys()) {
    if (!curr.results.some(r => keyOf(r) === key)) lines.push(`${key}: no longer tracked`);
  }
  return { lines, changedKeys };
}
