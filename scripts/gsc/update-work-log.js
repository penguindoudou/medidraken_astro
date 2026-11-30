/**
 * update-work-log.js
 *
 * Reads recent git commits, extracts changed content files (.astro, .md, .mdx),
 * and prepends new entries to plans/work-log.md between the
 * <!-- WORK-LOG-START --> / <!-- WORK-LOG-END --> anchors.
 *
 * Only processes commits not already present in the work-log (deduplication by
 * commit hash stored in a comment on each date-group header).
 *
 * Entries are dated by when the commit was first pushed to origin/main, which is
 * when Cloudflare deploys it. Push times come from git's reflog of origin/main,
 * so only pushes made from this checkout are known. Unpushed commits are skipped
 * until they are pushed.
 *
 * Usage:
 *   npm run gsc:log                              # last 30 commits (14-day measure window)
 *   npm run gsc:log -- --since 2026-07-01        # commits since a date
 *   npm run gsc:log -- --n 50                    # last N commits
 *   npm run gsc:log -- --dry-run                 # print what would be added, no write
 *   npm run gsc:log -- --measure-days 7          # early check 7 days after deploy instead of 14
 */

import fs            from 'node:fs';
import path          from 'node:path';
import { execSync }  from 'node:child_process';

// ─── Config ───────────────────────────────────────────────────────────────────

const WORK_LOG      = path.resolve(process.cwd(), 'plans/work-log.md');
const ANCHOR_START  = '<!-- WORK-LOG-START -->';
const ANCHOR_END    = '<!-- WORK-LOG-END -->';

/** File extensions treated as content changes worth logging. */
const CONTENT_EXTS  = new Set(['.astro', '.md', '.mdx']);

/** Paths to skip even if they match CONTENT_EXTS (plans, scripts, etc.). */
const SKIP_PREFIXES = [
  'plans/',
  'scripts/',
  'src/layouts/',
  'src/components/',
  'src/styles/',
];

// ─── CLI args ──────────────────────────────────────────────────────────────────

const rawArgs = process.argv.slice(2);

function getFlag(name) {
  const i = rawArgs.indexOf(`--${name}`);
  return i !== -1 ? (rawArgs[i + 1] ?? null) : null;
}
function hasFlag(name) { return rawArgs.includes(`--${name}`); }

const DRY_RUN = hasFlag('dry-run');
const SINCE   = getFlag('since');        // e.g. "2026-07-01"
const N       = parseInt(getFlag('n') ?? '30', 10);

const DEPLOY_REF = 'origin/main';

/** Days after deploy for the "measure after" date (early signal). Override with --measure-days. */
const MEASURE_DAYS  = parseInt(getFlag('measure-days') ?? '14', 10);

/** Snapshots cover the last 30 days, so from deploy + 30 a fresh fetch holds no pre-change days. */
const FULL_CHECK_DAYS = 30;

if (isNaN(MEASURE_DAYS) || MEASURE_DAYS < 1 || MEASURE_DAYS > 90) {
  console.error('--measure-days must be a number between 1 and 90');
  process.exit(1);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isContentFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!CONTENT_EXTS.has(ext)) return false;
  // .md / .mdx files must live under src/ — root-level docs (README, CHANGELOG, etc.) have no GSC relevance
  if (ext === '.md' || ext === '.mdx') {
    if (!filePath.startsWith('src/')) return false;
  }
  return !SKIP_PREFIXES.some(prefix => filePath.startsWith(prefix));
}

// ─── Git helpers ──────────────────────────────────────────────────────────────

/**
 * Returns an array of commit objects:
 *   { hash, date, subject, files: string[] }
 */
function getCommits() {
  const limit  = SINCE ? '' : `-${N}`;
  const sinceFlag = SINCE ? `--since="${SINCE}"` : '';

  const metaCmd = `git log ${limit} ${sinceFlag} --pretty=format:"%H|%as|%s"`.trim();
  const metaOut = execSync(metaCmd, { encoding: 'utf8' }).trim();

  if (!metaOut) return [];

  const commits = [];

  for (const line of metaOut.split('\n')) {
    const [hash, date, ...subjectParts] = line.split('|');
    const subject = subjectParts.join('|').trim();

    const filesOut = execSync(
      `git show --name-only --format="" ${hash}`,
      { encoding: 'utf8' }
    ).trim();

    const files = filesOut
      .split('\n')
      .map(f => f.trim())
      .filter(f => f && isContentFile(f));

    commits.push({ hash, date, subject, files });
  }

  return commits;
}

/**
 * Map of commit hash → local date (YYYY-MM-DD) of the push that first put it on DEPLOY_REF.
 * Commits pushed before the oldest reflog entry, or from another machine, are absent.
 */
function getPushDates() {
  let out;
  try {
    out = execSync(
      `git reflog show --date=format-local:%Y-%m-%d --format="%H|%gd|%gs" ${DEPLOY_REF}`,
      { encoding: 'utf8' }
    ).trim();
  } catch {
    return new Map();
  }

  const pushes = out.split('\n')
    .map(line => {
      const [hash, selector, ...msg] = line.split('|');
      return { hash, date: selector.match(/@\{(.+)\}$/)?.[1], isPush: msg.join('|').startsWith('update by push') };
    })
    .reverse(); // reflog lists newest first

  const pushDates = new Map();
  for (let i = 1; i < pushes.length; i++) {
    if (!pushes[i].isPush) continue;
    const published = execSync(`git rev-list ${pushes[i - 1].hash}..${pushes[i].hash}`, { encoding: 'utf8' })
      .split('\n').filter(Boolean);
    for (const hash of published) {
      if (!pushDates.has(hash)) pushDates.set(hash, pushes[i].date);
    }
  }
  return pushDates;
}

function getUnpushedHashes() {
  try {
    return new Set(execSync(`git rev-list ${DEPLOY_REF}..HEAD`, { encoding: 'utf8' }).split('\n').filter(Boolean));
  } catch {
    return new Set();
  }
}

// ─── Work-log helpers ─────────────────────────────────────────────────────────

function readWorkLog() {
  if (!fs.existsSync(WORK_LOG)) {
    console.error(`❌ ${WORK_LOG} not found. Create it first.`);
    process.exit(1);
  }
  return fs.readFileSync(WORK_LOG, 'utf8');
}

/** Extract hashes already recorded inside the WORK-LOG block. */
function extractKnownHashes(content) {
  const start = content.indexOf(ANCHOR_START);
  const end   = content.indexOf(ANCHOR_END);
  if (start === -1 || end === -1) return new Set();

  const block = content.slice(start, end);
  // Hashes are stored as <!-- hash:abc123def456 --> comments
  const hashRe = /<!-- hash:([0-9a-f]{40}) -->/g;
  const known  = new Set();
  let m;
  while ((m = hashRe.exec(block)) !== null) {
    known.add(m[1]);
  }
  return known;
}

/**
 * Build the new markdown block to insert, grouped by date (newest first).
 * Returns null if nothing new.
 */
function buildNewBlock(newCommits) {
  if (newCommits.length === 0) return null;

  const pushDates = getPushDates();
  // A pushed commit with no push record was pushed elsewhere or long ago: today is the safe guess.
  const today = new Date().toISOString().slice(0, 10);

  const byDeployDate = new Map();
  for (const c of newCommits) {
    const deployDate = pushDates.get(c.hash) ?? today;
    if (!byDeployDate.has(deployDate)) byDeployDate.set(deployDate, []);
    byDeployDate.get(deployDate).push(c);
  }

  const sortedDates = [...byDeployDate.keys()].sort((a, b) => b.localeCompare(a));

  const lines = [];
  for (const date of sortedDates) {
    lines.push(`## ${date}`);
    const dates = `measure after: ${addDays(date, MEASURE_DAYS)} | full check: ${addDays(date, FULL_CHECK_DAYS)}`;

    for (const c of byDeployDate.get(date)) {
      lines.push(`<!-- hash:${c.hash} -->`);
      if (c.files.length === 1) {
        lines.push(`- \`${c.files[0]}\` — ${c.subject} | ${dates}`);
      } else {
        lines.push(`- [${c.subject}] | ${dates}`);
        for (const file of c.files) {
          lines.push(`  - \`${file}\``);
        }
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

function run() {
  console.log('\n📋 Updating work-log...\n');

  const commits = getCommits();
  console.log(`Found ${commits.length} commit(s) in range.`);

  const content     = readWorkLog();
  const knownHashes = extractKnownHashes(content);
  console.log(`Already logged: ${knownHashes.size} commit hash(es).\n`);

  const unpushed = getUnpushedHashes();
  const pending = commits.filter(c => !knownHashes.has(c.hash) && c.files.length > 0);
  const newCommits = pending.filter(c => !unpushed.has(c.hash));
  const notYetPushed = pending.length - newCommits.length;
  if (notYetPushed > 0) {
    console.log(`Skipping ${notYetPushed} unpushed commit(s) — they are not live yet.`);
  }

  const newBlock = buildNewBlock(newCommits);

  if (!newBlock) {
    console.log('✅ Nothing new to add — work-log is up to date.\n');
    return;
  }

  console.log(`New commits with content changes: ${newCommits.length}`);

  if (DRY_RUN) {
    console.log('\n─── DRY RUN — would insert ──────────────────────────────────────────\n');
    console.log(newBlock);
    console.log('─────────────────────────────────────────────────────────────────────\n');
    console.log('(Run without --dry-run to write.)\n');
    return;
  }

  const startIdx = content.indexOf(ANCHOR_START);
  const endIdx   = content.indexOf(ANCHOR_END);

  if (startIdx === -1 || endIdx === -1) {
    console.error(`❌ Anchors not found in ${WORK_LOG}.`);
    console.error('   Expected: <!-- WORK-LOG-START --> and <!-- WORK-LOG-END -->');
    process.exit(1);
  }

  const before = content.slice(0, startIdx + ANCHOR_START.length);
  const after  = content.slice(endIdx);

  const existing = content.slice(startIdx + ANCHOR_START.length, endIdx).replace(/^\n/, '');

  const updated = before + '\n' + newBlock + (existing ? existing : '') + after;

  fs.writeFileSync(WORK_LOG, updated, 'utf8');

  console.log(`\n✅ Work-log updated: ${WORK_LOG}\n`);
  console.log('─── Added ───────────────────────────────────────────────────────────\n');
  console.log(newBlock);
  console.log('─────────────────────────────────────────────────────────────────────');
  console.log('\n⚠️  Remember: wait until the "measure after" date before treating');
  console.log('   GSC data for these pages as actionable, and until "full check" for a');
  console.log('   clean before/after (fetch on deploy day and again on the full-check date).\n');
}

run();
