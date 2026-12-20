/**
 * track-serp.js — Google.se rank tracker via DataForSEO.
 *
 * For each query in scripts/serp/queries.json (+ plans/gsc-tracked.json) it records:
 *   - the organic top 20 and the map pack on Google.se at Sweden level (live endpoint), and
 *   - the Google Maps top 20 seen from Nyköping, Gnesta and/or Oxelösund (town coordinates).
 * Saves a dated snapshot in plans/gsc-data/serp/ and prints what changed since the last one.
 * Why organic is Sweden-level and live: see README.md.
 *
 * Usage:
 *   npm run serp:track                       # organic live + Maps in the standard queue (a few minutes)
 *   npm run serp:track -- --dry-run          # list the calls and the estimated cost, spend nothing
 *   npm run serp:track -- --live             # Maps live too (answers at once, Maps costs ~3x)
 *   npm run serp:track -- --only "massage"   # just the queries containing this text
 *   npm run serp:track -- --resolve-all      # resolve every goto link, not only ours (many requests to Google)
 *   npm run serp:track -- --collect          # pick up queued Maps tasks after a timeout (no new cost)
 *   npm run serp:track -- --compare [old.json new.json]   # diff two snapshots (default: the last two)
 */

import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { getBalance, runLive, postTasks, getTask } from './lib/dataforseo.js';
import { parseOrganic, parseMaps, resolveOrganicUrls, ourPositions, mapLimit } from './lib/parse.js';
import { diffSnapshots } from './lib/diff.js';

dotenv.config({ quiet: true });

const ROOT = process.cwd();
const QUERIES_FILE = path.resolve(ROOT, 'scripts/serp/queries.json');
const GSC_TRACKED_FILE = path.resolve(ROOT, 'plans/gsc-tracked.json');
const DATA_DIR = path.resolve(ROOT, 'plans/gsc-data/serp');
const PENDING_FILE = path.join(DATA_DIR, 'pending.json');

// Prices in USD (checked 2026-12-19 via GET /v3/appendix/user_data). Organic is billed per 10 results.
const PRICE = { standard: 0.0006, live: 0.002 };
const ORGANIC_DEPTH = 20;
const MAPS_DEPTH = 20;

const args = process.argv.slice(2);
const has = (f) => args.includes(`--${f}`);
const flag = (f) => { const i = args.indexOf(`--${f}`); return i === -1 ? null : args[i + 1] ?? null; };

// ─── Jobs ──────────────────────────────────────────────────────────────────────

function loadJobs() {
  const cfg = JSON.parse(fs.readFileSync(QUERIES_FILE, 'utf8'));
  const queries = [...cfg.queries];
  if (fs.existsSync(GSC_TRACKED_FILE)) {
    const tracked = JSON.parse(fs.readFileSync(GSC_TRACKED_FILE, 'utf8')).tracked ?? [];
    for (const t of tracked) {
      if (!queries.some(q => q.keyword === t.query)) queries.push({ keyword: t.query, maps: [], fromGsc: true });
    }
  }
  const only = flag('only');
  const jobs = [];
  for (const q of queries) {
    if (only && !q.keyword.includes(only)) continue;
    jobs.push({ kind: 'organic', keyword: q.keyword, town: 'se', townName: 'Sverige', depth: ORGANIC_DEPTH, device: q.device, tag: `organic|se|${q.keyword}` });
    for (const townId of q.maps ?? []) {
      const town = cfg.towns[townId];
      if (!town) throw new Error(`Unknown town "${townId}" for "${q.keyword}"`);
      jobs.push({ kind: 'maps', keyword: q.keyword, town: townId, townName: town.name, lat: town.lat, lng: town.lng, depth: MAPS_DEPTH, device: q.device, tag: `maps|${townId}|${q.keyword}` });
    }
  }
  return jobs;
}

/** Organic always runs live (the standard queue returned distorted organic results); Maps runs queued unless --live. */
function estimate(jobs, mode) {
  return jobs.reduce((s, j) => s + (j.kind === 'organic' ? Math.ceil(j.depth / 10) * PRICE.live : PRICE[mode]), 0);
}

// ─── Fetching ──────────────────────────────────────────────────────────────────

/** Live calls, 3 at a time. Organic goto links are resolved right away (they expire). */
async function fetchLive(jobs) {
  let cost = 0;
  const raw = await mapLimit(jobs, 3, async (job) => {
    const { result, cost: c, error } = await runLive(job);
    cost += c;
    process.stdout.write(error ? 'x' : '.');
    return { job, result, error };
  });
  process.stdout.write('\n');
  return { records: await toRecords(raw), cost };
}

async function collectQueued(pending, timeoutMin) {
  const byTag = new Map(pending.jobs.map(j => [j.tag, j]));
  const done = new Map();
  const deadline = Date.now() + timeoutMin * 60_000;
  while (done.size < pending.tasks.length) {
    for (const t of pending.tasks) {
      if (done.has(t.id)) continue;
      const result = await getTask(t.kind, t.id);
      if (result) done.set(t.id, { job: byTag.get(t.tag), result });
    }
    if (done.size === pending.tasks.length) break;
    if (Date.now() > deadline) return null;
    console.log(`  Maps: ${done.size}/${pending.tasks.length} ready, waiting 30 s…`);
    await new Promise(r => setTimeout(r, 30_000));
  }
  return toRecords([...done.values()]);
}

// ─── Snapshot ──────────────────────────────────────────────────────────────────

/** Raw API results → one record per query and place ('se' for organic, a town id for Maps). */
async function toRecords(raw) {
  const records = [];
  let resolved = 0, fallback = 0;
  for (const { job, result, error } of raw) {
    const rec = { keyword: job.keyword, town: job.town, townName: job.townName };
    if (error) {
      rec.error = `${job.kind}: ${error}`;
      console.log(`⚠ ${job.keyword} @ ${job.townName} (${job.kind}) not fetched: ${error}`);
    } else if (job.kind === 'organic') {
      Object.assign(rec, parseOrganic(result, ORGANIC_DEPTH), { checkUrl: result?.check_url ?? null });
      const r = await resolveOrganicUrls(rec.organic, { all: has('resolve-all') });
      resolved += r.resolved; fallback += r.fallback;
    } else {
      rec.maps = parseMaps(result);
    }
    records.push(rec);
  }
  if (resolved || fallback) console.log(`Goto links: ${resolved} resolved, ${fallback} from the breadcrumb.`);
  return records;
}

function snapshotFiles() {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs.readdirSync(DATA_DIR).filter(f => /^serp-\d{4}-\d{2}-\d{2}.*\.json$/.test(f)).sort().map(f => path.join(DATA_DIR, f));
}

function saveSnapshot(snapshot) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const date = snapshot.date;
  let file = path.join(DATA_DIR, `serp-${date}.json`);
  if (fs.existsSync(file)) file = path.join(DATA_DIR, `serp-${date}-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.json`);
  fs.writeFileSync(file, JSON.stringify(snapshot, null, 2));
  return file;
}

// ─── Report ────────────────────────────────────────────────────────────────────

function printSummary(snapshot) {
  console.log(`\nMedidraken on Google.se, ${snapshot.date}. Organic top ${ORGANIC_DEPTH} and map pack: Sweden level. Maps top ${MAPS_DEPTH}: per town.\n`);
  const byKeyword = new Map();
  for (const r of snapshot.results) {
    const row = byKeyword.get(r.keyword) ?? { keyword: r.keyword, maps: [] };
    if (r.organic) Object.assign(row, { rec: r, pos: ourPositions(r) });
    if (r.maps) row.maps.push(`${r.townName.slice(0, 3)} ${ourPositions(r).maps ?? '–'}`);
    byKeyword.set(r.keyword, row);
  }
  const rows = [...byKeyword.values()].map(k => [
    k.keyword,
    k.pos?.organic ?? '–',
    k.pos?.pack ?? '–',
    k.maps.join(' · ') || 'n/a',
    k.rec?.organic?.find(x => x.rank === 1)?.domain ?? '–',
    (k.rec?.localPack ?? []).map(x => x.title).join(' | ') || '–',
  ]);
  const head = ['query', 'organic', 'pack', 'maps (per town)', '#1 organic', 'map pack'];
  const w = head.map((h, i) => Math.min(40, Math.max(h.length, ...rows.map(r => String(r[i]).length))));
  const line = (r) => r.map((c, i) => String(c).slice(0, 60).padEnd(w[i])).join('  ');
  console.log(line(head));
  rows.forEach(r => console.log(line(r)));
}

function printDiff(prevFile, snapshot) {
  if (!prevFile) { console.log('\nNo earlier snapshot: this run is the baseline.'); return; }
  const prev = JSON.parse(fs.readFileSync(prevFile, 'utf8'));
  const { lines, changedKeys } = diffSnapshots(prev, snapshot);
  console.log(`\nChanges since ${path.basename(prevFile)} (${changedKeys} of ${snapshot.results.length} records):`);
  console.log(lines.length ? lines.map(l => `  • ${l}`).join('\n') : '  none');
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function finish(records, { jobs, mode, cost }) {
  const order = (r) => jobs.findIndex(j => j.keyword === r.keyword);
  const results = records.sort((a, b) => order(a) - order(b));
  const prevFile = snapshotFiles().at(-1) ?? null;
  let balance = null;
  try { balance = await getBalance(); } catch { /* not essential */ }
  const snapshot = {
    date: new Date().toISOString().slice(0, 10),
    fetchedAt: new Date().toISOString(),
    mode, costUsd: Math.round(cost * 10000) / 10000, balanceAfterUsd: balance,
    organic: { location: 'Sweden (location_code 2752)', depth: ORGANIC_DEPTH },
    maps: { location: 'town coordinates, zoom 14', depth: MAPS_DEPTH },
    results,
  };
  const file = saveSnapshot(snapshot);
  printSummary(snapshot);
  printDiff(prevFile, snapshot);
  console.log(`\nSaved ${path.relative(ROOT, file)} · cost $${snapshot.costUsd} (${mode})${balance != null ? ` · balance $${balance}` : ''}`);
}

function clearPending() {
  if (fs.existsSync(PENDING_FILE)) fs.rmSync(PENDING_FILE);
}

async function main() {
  if (has('compare')) {
    const i = args.indexOf('--compare');
    const given = args.slice(i + 1, i + 3).filter(a => a.endsWith('.json'));
    const [a, b] = given.length === 2 ? given : snapshotFiles().slice(-2);
    if (!a || !b) throw new Error('Need two snapshots to compare.');
    const snap = JSON.parse(fs.readFileSync(b, 'utf8'));
    printSummary(snap);
    printDiff(a, snap);
    return;
  }

  if (has('collect')) {
    if (!fs.existsSync(PENDING_FILE)) throw new Error('No pending tasks (plans/gsc-data/serp/pending.json).');
    const pending = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
    const organicJobs = pending.jobs.filter(j => j.kind === 'organic');
    if (!pending.organicRecords.length && organicJobs.length) {
      console.log('The organic part did not finish last time: fetching it now (live).');
      const live = await fetchLive(organicJobs);
      pending.organicRecords = live.records;
      pending.cost += live.cost;
      fs.writeFileSync(PENDING_FILE, JSON.stringify(pending, null, 2));
    }
    console.log(`Collecting ${pending.tasks.length} Maps tasks queued at ${pending.postedAt}…`);
    const maps = await collectQueued(pending, Number(flag('timeout') ?? 30));
    if (!maps) { console.log('Still not ready. Run --collect again later.'); process.exit(2); }
    await finish([...pending.organicRecords, ...maps], { jobs: pending.jobs, mode: 'standard', cost: pending.cost });
    clearPending();
    return;
  }

  const mode = has('live') ? 'live' : 'standard';
  const jobs = loadJobs();
  const est = estimate(jobs, mode);
  const organicJobs = jobs.filter(j => j.kind === 'organic');
  const mapsJobs = jobs.filter(j => j.kind === 'maps');
  console.log(`${organicJobs.length} organic calls (live, top ${ORGANIC_DEPTH}) + ${mapsJobs.length} Maps calls (${mode === 'live' ? 'live' : 'queued'}), estimated $${est.toFixed(4)}.`);

  if (has('dry-run')) {
    for (const j of jobs) console.log(`  ${j.kind.padEnd(7)} ${j.townName.padEnd(10)} ${j.keyword}`);
    return;
  }

  if (fs.existsSync(PENDING_FILE)) {
    throw new Error('Earlier queued tasks are not collected yet: run `npm run serp:track -- --collect` first (or remove plans/gsc-data/serp/pending.json).');
  }
  const balance = await getBalance();
  if (balance < est) throw new Error(`Balance $${balance} is below the estimate $${est.toFixed(4)}.`);

  if (mode === 'live') {
    const { records, cost } = await fetchLive(jobs);
    await finish(records, { jobs, mode, cost });
    return;
  }

  // Queue Maps first so the queue works on it while the organic calls run.
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tasks = mapsJobs.length ? (await postTasks('maps', mapsJobs)).map(t => ({ ...t, kind: 'maps' })) : [];
  const pending = { postedAt: new Date().toISOString(), jobs, tasks, cost: tasks.reduce((s, t) => s + t.cost, 0), organicRecords: [] };
  fs.writeFileSync(PENDING_FILE, JSON.stringify(pending, null, 2));
  console.log(`Queued ${tasks.length} Maps tasks. Fetching organic…`);

  const live = await fetchLive(organicJobs);
  pending.organicRecords = live.records;
  pending.cost += live.cost;
  fs.writeFileSync(PENDING_FILE, JSON.stringify(pending, null, 2));

  const maps = await collectQueued(pending, Number(flag('timeout') ?? 20));
  if (!maps) { console.log('Maps timed out. The tasks stay queued and paid for: run `npm run serp:track -- --collect` later.'); process.exit(2); }
  await finish([...live.records, ...maps], { jobs, mode, cost: pending.cost });
  clearPending();
}

main().catch(err => { console.error(`✖ ${err.message}`); process.exit(1); });
