#!/usr/bin/env node
/**
 * prune-snapshots.js
 *
 * Prunes old gsc-keywords-*.json snapshots from plans/gsc-data/.
 *
 * Each snapshot holds the previous 30 days of GSC data, so snapshots taken a few
 * days apart are nearly identical. The keep set is:
 *   - last RECENT_DAYS (default 90): the last fetch of each day
 *   - older: a chain of snapshots at least CHECKPOINT_GAP_DAYS apart, so each one
 *     covers its own month and together they form a continuous history
 *
 * Runs as dry-run by default. Pass --confirm to actually delete.
 * plans/gsc-data/ is git-ignored, so deleted snapshots cannot be restored.
 *
 * Usage:
 *   node scripts/gsc/prune-snapshots.js                    # dry run
 *   node scripts/gsc/prune-snapshots.js --confirm          # delete
 *   node scripts/gsc/prune-snapshots.js --recent-days 60   # keep daily snapshots for 60 days instead of 90
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../plans/gsc-data');

// The first fetch of a day is gsc-keywords-YYYY-MM-DD.json, later ones get a -HHMMSS suffix.
const SNAPSHOT_RE = /^gsc-keywords-(\d{4}-\d{2}-\d{2})(?:-(\d{6}))?\.json$/;

// 28, not 30, so fetching on the same date every month always qualifies, February included.
const CHECKPOINT_GAP_DAYS = 28;

const args        = process.argv.slice(2);
const DRY_RUN     = !args.includes('--confirm');
const DAYS_INDEX  = args.indexOf('--recent-days');
const RECENT_DAYS = DAYS_INDEX !== -1 ? parseInt(args[DAYS_INDEX + 1], 10) : 90;

if (Number.isNaN(RECENT_DAYS) || RECENT_DAYS < 1) {
  console.error('Error: --recent-days requires a positive integer.');
  process.exit(1);
}

function daysBetween(fromDate, toDate) {
  return Math.round((Date.parse(toDate) - Date.parse(fromDate)) / 86_400_000);
}

function readSnapshots() {
  return fs.readdirSync(DATA_DIR)
    .map(file => {
      const m = file.match(SNAPSHOT_RE);
      return m && { file, date: m[1], time: m[2] ?? '' };
    })
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

/** Last fetch of each day, oldest day first. Expects `snapshots` sorted by date and time. */
function lastFetchPerDay(snapshots) {
  const byDate = new Map();
  for (const s of snapshots) byDate.set(s.date, s);
  return [...byDate.values()];
}

function checkpointChain(dailySnapshots) {
  const chain = [];
  for (const s of dailySnapshots) {
    const previous = chain.at(-1);
    if (!previous || daysBetween(previous.date, s.date) >= CHECKPOINT_GAP_DAYS) chain.push(s);
  }
  return chain;
}

function main() {
  let snapshots;
  try {
    snapshots = readSnapshots();
  } catch (err) {
    console.error(`Error reading data directory: ${DATA_DIR}\n${err.message}`);
    process.exit(1);
  }

  if (snapshots.length === 0) {
    console.log('No gsc-keywords-*.json files found. Nothing to prune.');
    return;
  }

  const today  = new Date().toISOString().slice(0, 10);
  const daily  = lastFetchPerDay(snapshots);
  const recent = daily.filter(s => daysBetween(s.date, today) < RECENT_DAYS);
  const checkpoints = checkpointChain(daily.filter(s => daysBetween(s.date, today) >= RECENT_DAYS));

  const keepSet  = new Set([...recent, ...checkpoints].map(s => s.file));
  const checkpointFiles = new Set(checkpoints.map(s => s.file));
  const toDelete = snapshots.filter(s => !keepSet.has(s.file));

  const label = DRY_RUN ? '[DRY RUN] ' : '';

  console.log(`\n${label}gsc:prune — snapshot pruner`);
  console.log(`  Data dir : ${DATA_DIR}`);
  console.log(`  Total    : ${snapshots.length} gsc-keywords-*.json files`);
  console.log(`  Keep set : ${keepSet.size} files (${recent.length} daily from the last ${RECENT_DAYS} days + ${checkpoints.length} checkpoints ≥${CHECKPOINT_GAP_DAYS} days apart)\n`);

  if (toDelete.length === 0) {
    console.log('✅  Nothing to prune — all files are in the keep set.');
    return;
  }

  console.log(`Files that ${DRY_RUN ? 'would be' : 'will be'} deleted (${toDelete.length}):`);
  for (const s of toDelete) {
    console.log(`  🗑  ${s.file}`);
  }

  console.log('\nFiles that will be kept:');
  for (const file of [...keepSet].sort()) {
    console.log(`  ✅  ${file}${checkpointFiles.has(file) ? '  📅 checkpoint' : ''}`);
  }

  if (DRY_RUN) {
    console.log('\n⚠️  Dry run — nothing deleted.');
    console.log('   Run `npm run gsc:prune:run` to actually delete. Deleted snapshots cannot be restored.');
    return;
  }

  let deleted = 0;
  let errors  = 0;

  for (const s of toDelete) {
    try {
      fs.unlinkSync(path.join(DATA_DIR, s.file));
      console.log(`  ✔  Deleted: ${s.file}`);
      deleted++;
    } catch (err) {
      console.error(`  ✖  Failed to delete ${s.file}: ${err.message}`);
      errors++;
    }
  }

  console.log(`\nDone. Deleted ${deleted} file(s).${errors > 0 ? ` ${errors} error(s).` : ''}`);

  if (errors > 0) {
    process.exit(1);
  }
}

main();
