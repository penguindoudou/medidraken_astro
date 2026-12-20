#!/usr/bin/env node
// Before/after captures for the standing "waiting for Simon" page.
//
//   node scripts/review/capture.mjs scripts/review/manifests/<batch>.mjs [--only id1,id2] [--out dir]
//   node scripts/review/capture.mjs --board [--out dir]     (rebuild the page only, e.g. after to-dos change)
//
// Reads a batch manifest (see README.md), drives the system Chrome over the DevTools
// protocol (no npm dependencies), and writes to _review/board/:
//   img/<batch>-*.webp    cropped before/after screenshots, recordings and "what changed" overlays
//   batches/<batch>.json  that batch's cards + image paths + evidence
// Then it builds the page from board.mjs (which batches are on it) and plans/growth/todos.md:
//   data.json, index.html (copied from page/index.html), publish.json (the files to publish).
// Each card records the PR commit it was captured from. A re-run reuses a card's shots while its
// definition is unchanged and the PR's newer commits touch none of its files; --all re-captures
// everything, --only some cards. Cards whose files changed since their shots are marked outdated.
// One Chrome at a time; it is closed at the end, also on errors.

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { textJs, diffText, newText, liveSentences, drawJs, itemKey, norm, COLORS, HAS_TEXT, pageTextJs, revealJs } from './text.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const VIEWPORTS = {
  mobile: { width: 375, height: 812, deviceScaleFactor: 2, mobile: true },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- leftovers ----------
// An interrupted run can leave its temp Chrome profile or frames folder behind. Delete only
// folders in the OS temp dir named exactly like the ones this script makes, older than 2 days.
// Nothing else, ever.
async function cleanLeftovers() {
  const tmp = os.tmpdir();
  const cutoff = Date.now() - 2 * 24 * 3600 * 1000;
  for (const name of await fs.readdir(tmp).catch(() => [])) {
    if (!/^review-(chrome|frames)-[A-Za-z0-9]{6}$/.test(name)) continue; // mkdtemp adds 6 characters
    const p = path.join(tmp, name);
    const st = await fs.lstat(p).catch(() => null);
    if (!st?.isDirectory() || st.mtimeMs > cutoff) continue; // never follows a symlink
    await fs.rm(p, { recursive: true, force: true }).catch(() => {});
    console.log(`Removed a leftover temp folder: ${p}`);
  }
}
await cleanLeftovers();

// ---------- args ----------
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const optValues = new Set(['--only', '--out'].map(opt));
const all = args.includes('--all');
const manifestPath = args.find((a) => !a.startsWith('--') && !optValues.has(a));
const boardOnly = args.includes('--board');
if (!manifestPath && !boardOnly) {
  console.error('usage: capture.mjs <manifest.mjs> [--only id,id | --all] [--out dir]\n       capture.mjs --board [--out dir]');
  process.exit(1);
}
const only = opt('--only')?.split(',');
const outDir = path.resolve(opt('--out') ?? path.join(ROOT, '_review', 'board'));
const imgDir = path.join(outDir, 'img');
await fs.mkdir(imgDir, { recursive: true });
await fs.mkdir(path.join(outDir, 'batches'), { recursive: true });

// ---------- CDP ----------
class CDP {
  constructor(ws) {
    this.ws = ws;
    this.n = 0;
    this.pending = new Map();
    this.listeners = new Set();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else for (const l of this.listeners) l(m);
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.n;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  once(method, sessionId, timeout = 45000) {
    return new Promise((res, rej) => {
      const l = (m) => {
        if (m.method === method && m.sessionId === sessionId) done(() => res(m.params));
      };
      const t = setTimeout(() => done(() => rej(new Error(`timeout waiting for ${method}`))), timeout);
      const done = (f) => {
        clearTimeout(t);
        this.listeners.delete(l);
        f();
      };
      this.listeners.add(l);
    });
  }
}

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const c of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try {
      return execFileSync('which', [c], { encoding: 'utf8' }).trim();
    } catch {}
  }
  throw new Error('No Chrome found; set CHROME=/path/to/chrome');
}

async function launch() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'review-chrome-'));
  const proc = spawn(
    findChrome(),
    [
      '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run',
      '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--disable-gpu',
      '--disable-dev-shm-usage', '--disable-extensions', 'about:blank',
    ],
    { stdio: 'ignore' },
  );
  // Never leave Chrome behind, also when the run crashes.
  const kill = () => { try { proc.kill('SIGKILL'); } catch {} };
  process.once('exit', kill);
  // Ctrl-C or a kill: exit normally, so the line above stops Chrome (else it outlives the run).
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(sig, () => process.exit(130));
  let port;
  for (let i = 0; i < 300 && !port; i++) {
    await sleep(100);
    try {
      port = (await fs.readFile(path.join(dir, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
    } catch {}
  }
  if (!port) {
    kill();
    throw new Error('Chrome did not start');
  }
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  // Chrome writes its profile (cache, crash reports) as it quits: wait until it has exited before the
  // folder is removed, else it writes after the rm and leaves review-chrome-* behind.
  const exited = new Promise((r) => (proc.exitCode !== null || proc.signalCode !== null ? r() : proc.once('exit', r)));
  const within = (ms) => Promise.race([exited.then(() => true), sleep(ms).then(() => false)]);
  const close = async () => {
    try { ws.send(JSON.stringify({ id: 999999, method: 'Browser.close' })); } catch {}
    if (!(await within(5000))) {
      proc.kill('SIGTERM');
      if (!(await within(3000))) { kill(); await within(2000); }
    }
    try { ws.close(); } catch {}
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  };
  return { cdp: new CDP(ws), close };
}

// A fresh tab per capture, so scroll and fold-out state never leak between shots.
async function openPage(cdp, url, viewport) {
  const vp = VIEWPORTS[viewport] ?? viewport;
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => cdp.send(m, p, s);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', vp);
  if (vp.mobile) {
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Network.setUserAgentOverride', { userAgent: MOBILE_UA });
  }
  for (let attempt = 1; ; attempt++) { // one retry: a slow preview load shouldn't drop a shot
    // Handle the rejection up front: if navigate itself stalls, a bare timeout would crash the run.
    const loaded = cdp.once('Page.loadEventFired', s).then(() => null, (e) => e);
    try {
      const nav = await send('Page.navigate', { url });
      if (nav.errorText) throw new Error(`${nav.errorText} loading ${url}`);
      const err = await loaded;
      if (err) throw err;
      break;
    } catch (e) {
      if (attempt === 2) {
        await cdp.send('Target.closeTarget', { targetId }).catch(() => {});
        throw e;
      }
    }
  }
  const page = {
    vp,
    send,
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`in page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    },
    close: () => cdp.send('Target.closeTarget', { targetId }),
  };
  // Settle: fonts, lazy images (scroll through once), then back to the top.
  await page.eval(`(async()=>{
    await document.fonts.ready;
    const H=()=>document.documentElement.scrollHeight;
    for(let y=0;y<H();y+=innerHeight*0.7){scrollTo(0,y);await new Promise(r=>setTimeout(r,70));}
    scrollTo(0,0);
    await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,6000)})));
    await new Promise(r=>setTimeout(r,500));
  })()`);
  return page;
}

// Element locator: {selector, text?, nth?}. With `text`, matches are the deepest elements whose
// text includes it (so '*' + text finds the exact line, not <body>).
const findAllJs = (loc) => `(()=>{
  const all=[...document.querySelectorAll(${JSON.stringify(loc.selector)})];
  const t=${JSON.stringify(loc.text ?? null)};
  if(!t)return all;
  const m=all.filter(e=>e.textContent.replace(/\\s+/g,' ').includes(t));
  return m.filter(e=>!m.some(o=>o!==e&&e.contains(o)));})()`;
const findJs = (loc) => `(${findAllJs(loc)}[${loc.nth ?? 0}]||null)`;

// Numbered outlines over what changed, so the eye lands on it and the number matches the card's list.
// marks: [{selector, text?, nth?, all?, n?, color} | {r: [x0,y0,x1,y1], n, color}]. Returns boxes drawn per mark.
async function drawMarks(page, marks, clip) {
  if (!marks.length) return [];
  await page.send('Page.bringToFront');
  const drawn = await page.eval(drawJs(marks, clip, findAllJs));
  await sleep(150); // let the boxes paint before the shot
  return drawn;
}

async function runStep(page, st) {
  if (st.wait) await sleep(st.wait);
  if (st.scrollTo !== undefined) {
    const behavior = st.smooth ? 'smooth' : 'instant';
    if (typeof st.scrollTo === 'number') await page.eval(`scrollTo({top:${st.scrollTo},behavior:'${behavior}'})`);
    else
      await page.eval(`(()=>{const e=${findJs(st.scrollTo)};if(!e)throw new Error('no element for scrollTo');
        scrollTo({top:e.getBoundingClientRect().top+scrollY-${st.scrollTo.offset ?? 80},behavior:'${behavior}'})})()`);
  }
  if (st.scrollBy !== undefined)
    await page.eval(`scrollBy({top:${st.scrollBy},behavior:'${st.smooth ? 'smooth' : 'instant'}'})`);
  if (st.click || st.hover || st.tap) {
    const loc = st.click ?? st.hover ?? st.tap;
    const box = await page.eval(`(()=>{const e=${findJs(loc)};if(!e)return null;e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    if (!box) throw new Error(`element not found: ${JSON.stringify(loc)}`);
    await sleep(150);
    if (st.tap) {
      const tp = [{ x: box.x, y: box.y }];
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp });
      await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
      if (st.click) {
        for (const type of ['mousePressed', 'mouseReleased'])
          await page.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
      }
    }
  }
  if (st.eval) await page.eval(st.eval);
  if (st.after) await sleep(st.after);
}

// Clip in document coordinates for a shot: {selector,text,nth} | {fold:true} | {y,height}.
async function clipFor(page, shot) {
  const { width, height } = page.vp;
  if (shot.fold) {
    const y = await page.eval('scrollY');
    return { x: 0, y, width, height: shot.height ?? height };
  }
  if (shot.y !== undefined) return { x: 0, y: shot.y, width, height: shot.height };
  const r = await page.eval(`(()=>{const e=${findJs(shot)};if(!e)return null;const r=e.getBoundingClientRect();
    return {x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height,H:document.documentElement.scrollHeight}})()`);
  if (!r) throw new Error(`selector not found: ${JSON.stringify(shot)}`);
  const pad = shot.pad ?? 0;
  const full = shot.fullWidth ?? true; // full-width crops read better than tight element boxes
  const x = full ? 0 : Math.max(0, r.x - pad);
  const y = Math.max(0, r.y - pad + (shot.offsetY ?? 0));
  const w = full ? width : Math.min(width - x, r.w + 2 * pad);
  let h = Math.min(r.h + 2 * pad - (shot.offsetY ?? 0) + (shot.extend ?? 0), r.H - y);
  if (shot.maxHeight) h = Math.min(h, shot.maxHeight);
  return { x, y, width: w, height: h };
}

// Each webp stays under MAX_BYTES (phones load them over mobile data): if a shot is bigger, it is
// taken again at a lower quality, then smaller. The diff overlay and crop scale with it.
const MAX_BYTES = 150 * 1024;
const TRIES = [[78, 1], [62, 1], [62, 0.75], [55, 0.6], [50, 0.5]];
async function screenshot(page, clip, file, quality) {
  const png = file.endsWith('.png'); // png: lossless, for the pixel diff
  const tries = png ? [[0, 1]] : quality ? [[quality, 1]] : TRIES;
  let buf;
  await page.send('Page.bringToFront'); // a tab in the background draws no frames, so its screenshot would wait forever
  for (const [q, scale] of tries) {
    const { data } = await page.send('Page.captureScreenshot', {
      format: png ? 'png' : 'webp', ...(png ? {} : { quality: q }), clip: { ...clip, scale }, captureBeyondViewport: true,
    });
    buf = Buffer.from(data, 'base64');
    if (png || buf.length <= MAX_BYTES) break;
  }
  if (!png && buf.length > MAX_BYTES) console.warn(`  ! ${path.basename(file)} is ${Math.round(buf.length / 1024)} KB even at the smallest size`);
  await fs.writeFile(file, buf);
}

// "Highlight what changed": a pink overlay of the pixels that differ, offered only where the layout
// is stable (a text or button change): at least this share of the after shot's content rows is
// unchanged from the before shot. A redesign keeps almost none. A shot can force it with diff: true
// or turn it off with diff: false.
const STABLE_MIN = 0.6;
// Crop to the changed part when that part is less than this share of the shot's height.
const CROP_MAX = 0.6;
function cropFor(bbox, [w, h]) {
  if (!bbox) return null;
  const pad = Math.round(w * 0.12);
  let top = Math.max(0, bbox[1] - pad);
  let bottom = Math.min(h, bbox[3] + pad);
  const min = Math.round(w * 0.5); // never a sliver
  if (bottom - top < min) {
    const grow = (min - (bottom - top)) / 2;
    top = Math.max(0, Math.round(top - grow));
    bottom = Math.min(h, top + min);
  }
  return bottom - top < h * CROP_MAX ? { y: top, h: bottom - top } : null;
}

// ---------- evidence probes (no browser unless type=eval) ----------
async function probe(cdp, p, bases) {
  if (!p) return null;
  if (p.text !== undefined) return p.text;
  const url = p.url?.startsWith('http') ? p.url : bases[p.side ?? 'after'] + p.url;
  if (p.type === 'eval') {
    const page = await openPage(cdp, url, p.viewport ?? 'mobile');
    try { return String(await page.eval(p.js)); } finally { await page.close(); }
  }
  const res = await fetch(url, {
    method: p.method ?? 'GET',
    body: p.body,
    redirect: p.type === 'status' ? 'follow' : 'manual',
    headers: { 'user-agent': 'medidraken-review-capture', ...(p.reqHeaders ?? {}) },
  });
  if (p.type === 'status') {
    const text = { 200: 'OK', 204: 'OK, no content', 400: 'Bad request', 403: 'Forbidden', 404: 'Not found' }[res.status] ?? '';
    const moved = res.redirected ? ` (after a redirect to ${new URL(res.url).pathname})` : '';
    return `${res.status} ${text}${moved}`.trim();
  }
  if (p.type === 'headers') {
    const parts = [`${res.status}`];
    for (const h of p.headers ?? []) parts.push(`${h}: ${res.headers.get(h) ?? '(none)'}`);
    return parts.join('\n');
  }
  const body = await res.text();
  if (p.type === 'regex') {
    const all = [...body.matchAll(new RegExp(p.pattern, 'gs'))].map((m) => m[1] ?? m[0]);
    const vals = p.unique ? [...new Set(all)] : all;
    return vals.length ? vals.slice(0, p.max ?? 5).map(p.raw ? (v) => v : decode).join('\n') : '(not found)';
  }
  if (p.type === 'jsonld') {
    const types = [...body.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].flatMap((m) => {
      try {
        const d = JSON.parse(m[1]);
        return (Array.isArray(d) ? d : d['@graph'] ?? [d]).map((x) => x['@type']);
      } catch { return ['(invalid JSON)']; }
    });
    return types.length ? types.join(', ') : '(none)';
  }
  throw new Error(`unknown probe type ${p.type}`);
}
const decode = (s) =>
  s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&rarr;/g, '→').replace(/\s+/g, ' ').trim();

// ---------- PR commits (stale-shot guard and reuse) ----------
// Public GitHub API; GITHUB_TOKEN or GH_TOKEN raise the rate limit. Without it (offline, limit hit)
// nothing is reused and nothing is marked outdated.
const ghCache = new Map();
async function gh(pathname) {
  if (!ghCache.has(pathname)) {
    const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
    ghCache.set(pathname, fetch(`https://api.github.com/${pathname}`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'medidraken-review-capture', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    }).then(async (r) => (r.ok ? r.json() : Promise.reject(new Error(`GitHub ${r.status} for ${pathname}`)))));
  }
  return ghCache.get(pathname);
}
const prPath = (pr) => pr?.match(/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)/);
async function headSha(group) {
  const m = prPath(group.pr);
  if (!m) return null;
  try { return (await gh(`repos/${m[1]}/pulls/${m[2]}`)).head.sha; }
  catch (e) { console.warn(`  ! ${e.message}: no commit check for ${group.id}`); return null; }
}
async function filesBetween(group, from, to) {
  const m = prPath(group.pr);
  const d = await gh(`repos/${m[1]}/compare/${from}...${to}`);
  return (d.files ?? []).map((f) => f.filename);
}
// Files that can change any card's look, besides the card's own files.
const SHARED = [/^src\/styles\//, /^src\/layouts\//, /^src\/components\/ui\//, /^astro\.config\./, /^src\/middleware\./, /^public\/_headers$/, /^package(-lock)?\.json$/];
const siteFile = (f) => /^(src|public)\//.test(f) || /^astro\.config\./.test(f) || /^package(-lock)?\.json$/.test(f);
function touching(card, changed) {
  const own = card.files ?? [];
  return changed.filter((f) => siteFile(f) && (!own.length || own.includes(f) || SHARED.some((r) => r.test(f))));
}
// Why a card captured at card.sha may no longer match the PR's head: the files that changed, or null.
async function staleFiles(card, group, head) {
  if (!card.sha || !head || card.sha === head) return card.sha && card.sha === head ? [] : null;
  try { return touching(card, await filesBetween(group, card.sha, head)); }
  catch (e) { console.warn(`  ! ${e.message}`); return null; }
}
// What a card's shots depend on, so a changed shot spec means a new capture.
const specHash = (card, bases) => createHash('sha256')
  .update(JSON.stringify([card.shots ?? [], card.anims ?? [], card.evidence ?? [], card.changes ?? [], card.text ?? [], bases, TEXT_VERSION]))
  .digest('hex').slice(0, 16);
const FRAME_MS = 280; // a recording frame, about half the speed it was taken at
const HOLD_MS = 1200; // a step's key frame (e.g. before a tap)
const TEXT_VERSION = 6; // bump when the text diff changes, so every card is taken again

// ---------- capture one batch ----------
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const failures = [];
if (manifestPath) await captureBatch((await import(pathToFileURL(path.resolve(manifestPath)).href)).default);
await buildBoard();
if (failures.length) {
  console.log(`\n${failures.length} capture(s) failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 2;
}

async function captureBatch(manifest) {
const dataFile = path.join(outDir, 'batches', `${manifest.id}.json`);
const prev = existsSync(dataFile) ? JSON.parse(await fs.readFile(dataFile, 'utf8')) : { cards: [] };
const prevById = new Map(prev.cards.map((c) => [c.id, c]));
const groups = Object.fromEntries(manifest.groups.map((g) => [g.id, g]));
const heads = {};
for (const g of manifest.groups) heads[g.id] = await headSha(g);
const { cdp, close } = await launch();
const outCards = [];
let reused = 0;
let live = null; // the live site's sentences, read once per run when a card has a new page
// Every fold-out and accordion opened first (revealJs), so text behind one counts as on the live site;
// text that stays hidden (e.g. display:none with no way to open it) is left out and so counts as new.
const readLive = async (url) => {
  const page = await openPage(cdp, url, 'desktop');
  try {
    await page.eval(revealJs);
    return (await page.eval(textJs(null))).map((b) => b.t);
  } finally { await page.close().catch(() => {}); }
};
const corpus = async (base) => (live ??= await liveSentences(base, path.join(outDir, 'live-text.json'), readLive));

try {
  for (const [i, card] of manifest.cards.entries()) {
    const g = groups[card.group];
    const bases = { before: g.before ?? manifest.before, after: g.after };
    const hash = specHash(card, bases);
    const old = prevById.get(card.id);
    // Keep the old captures (titles, tags and texts always come fresh from the manifest) when asked
    // to (--only), or when nothing the shots depend on has changed since they were taken.
    let keep = !!old && only && !only.includes(card.id);
    if (old && !only && !all && old.hash === hash) {
      const stale = await staleFiles(old, g, heads[card.group]);
      if (stale && !stale.length) { keep = true; reused++; }
    }
    if (keep) {
      const fresh = old.hash === hash && (await staleFiles(old, g, heads[card.group]))?.length === 0;
      outCards.push({ ...card, shots: old.shots ?? [], anims: old.anims ?? [], evidence: old.evidence ?? [],
        items: old.items ?? [], reused: old.reused ?? [], textCount: old.textCount, allText: old.allText, hash: old.hash, sha: fresh ? heads[card.group] : old.sha, capturedAt: old.capturedAt });
      continue;
    }
    console.log(`[${i + 1}/${manifest.cards.length}] ${card.id}`);
    const out = { ...card, shots: [], anims: [], evidence: [], items: [], reused: [], hash, sha: heads[card.group], capturedAt: new Date().toISOString() };
    // The card's list of changes, numbered: the manifest's own items first (design, images), then
    // every text change found in the shots, then the manifest's word pairs not already found.
    const items = new Map(); // itemKey -> item
    for (const ch of card.changes ?? []) items.set(`manual|${items.size}`, { n: items.size + 1, op: ch.type, text: ch.text, shots: [] });
    const reusedText = new Set(); // new pages: text already on the live site
    const allText = []; // new pages: every text block in the shots, in reading order, for "Show all text"

    for (const [k, shot] of (card.shots ?? []).entries()) {
      const vp = shot.viewport ?? 'mobile';
      const res = { label: shot.label, viewport: vp, note: shot.note, path: shot.path, items: [] };
      const sides = [['after', shot.path]];
      const bPath = shot.beforePath === undefined ? shot.path : shot.beforePath;
      if (bPath) sides.unshift(['before', bPath]);
      const base = `img/${slug(manifest.id)}-${slug(card.id)}-${k}-${vp}`;
      const wantDiff = bPath && shot.diff !== false;
      const wantText = shot.text !== false;
      const rawDir = wantDiff ? await fs.mkdtemp(path.join(os.tmpdir(), 'review-frames-')) : null;
      const open = {}; // side -> {page, spec, clip, blocks}
      try {
        // Both sides open at once: the text on both is needed before either is marked.
        for (const [side, p] of sides) {
          const spec = { ...shot, ...(shot[side] ?? {}) }; // per-side overrides: before:{selector,...}
          try {
            const page = await openPage(cdp, bases[side] + p, vp);
            open[side] = { page, spec };
            for (const st of spec.steps ?? []) await runStep(page, st);
            // e.g. fixed bars that would float over a crop. Inline styles, since a CSP may block a <style> tag.
            if (manifest.hideInShots?.length)
              await page.eval(`document.querySelectorAll(${JSON.stringify(manifest.hideInShots.join(','))})
                .forEach((e) => e.style.setProperty('display', 'none', 'important'))`);
            open[side].clip = await clipFor(page, spec);
            if (wantText) {
              open[side].blocks = await page.eval(textJs(open[side].clip));
              open[side].pageText = await page.eval(pageTextJs);
            }
          } catch (e) {
            failures.push(`${card.id} shot ${k} ${side}: ${e.message}`);
            console.warn('  !', e.message);
            await open[side]?.page.close().catch(() => {});
            delete open[side];
          }
        }
        // Text changes in this shot, numbered per card (the same change in two shots keeps one number).
        let found = [];
        if (wantText && open.after?.blocks) {
          if (bPath && open.before?.blocks) found = diffText(open.before.blocks, open.after.blocks, { before: open.before.pageText, after: open.after.pageText });
          else if (!bPath) {
            // If the live site can't be read, this card's text all counts as new (never hidden) and the run goes on.
            let set;
            try { set = await corpus(manifest.before); }
            catch (e) { set = new Set(); failures.push(`${card.id} shot ${k}: live site not read, all text marked new (${e.message})`); }
            const r = newText(open.after.blocks, set);
            found = r.items;
            for (const t of r.reused) reusedText.add(t);
            for (const b of r.all) if (!allText.some((x) => x.t === b.t)) allText.push(b);
          }
        }
        for (const f of found) {
          const key = itemKey(f);
          let it = items.get(key);
          if (!it) items.set(key, (it = { n: items.size + 1, op: f.op, before: f.before, after: f.after, parts: f.parts, btn: f.btn, fold: f.fold, shots: [] }));
          if (!it.shots.includes(k)) it.shots.push(k);
          f.n = it.n;
          res.items.push(it.n);
        }
        for (const [side] of sides) {
          const o = open[side];
          if (!o) continue;
          const file = `${base}-${side}.webp`;
          try {
            if (rawDir) await screenshot(o.page, o.clip, path.join(rawDir, `${side}.png`)); // unmarked, lossless
            const design = (o.spec.mark ?? []).map((m) => ({ ...m, color: COLORS.design }));
            for (const m of design) if (m.n && !res.items.includes(m.n)) res.items.push(m.n);
            // Changes inside one closed fold-out share its outline: one box, numbered "3, 4".
            const byRect = new Map();
            for (const f of found) for (const r of side === 'after' ? f.ra : f.rb) {
              const key = r.join(',');
              const m = byRect.get(key);
              if (m) m.n = `${m.n}, ${f.n}`;
              else byRect.set(key, { r, n: f.n, color: side === 'before' ? COLORS.removed : COLORS[f.op] });
            }
            const textMarks = [...byRect.values()];
            const drawn = await drawMarks(o.page, [...design, ...textMarks], o.clip);
            if (design.some((_, j) => !drawn[j])) failures.push(`${card.id} shot ${k} ${side}: no element to mark`);
            if (drawn.length) res.marked = true;
            await screenshot(o.page, o.clip, path.join(outDir, file), o.spec.quality);
            res[side] = file;
          } catch (e) {
            failures.push(`${card.id} shot ${k} ${side}: ${e.message}`);
            console.warn('  !', e.message);
          }
        }
        res.items.sort((a, b) => a - b);
        if (rawDir && res.before && res.after) {
          try {
            const d = JSON.parse(execFileSync('python3', [
              path.join(HERE, 'diff-shots.py'), path.join(rawDir, 'before.png'), path.join(rawDir, 'after.png'),
              path.join(rawDir, 'before-diff.webp'), path.join(rawDir, 'after-diff.webp'),
            ], { encoding: 'utf8' }));
            res.changed = d.frac;
            res.stable = d.stable;
            res.size = { before: d.beforeSize, after: d.afterSize };
            if (shot.diff === true || (d.frac > 0 && d.stable >= STABLE_MIN)) {
              for (const side of ['before', 'after']) {
                await fs.copyFile(path.join(rawDir, `${side}-diff.webp`), path.join(outDir, `${base}-${side}-diff.webp`));
                res[`${side}Diff`] = `${base}-${side}-diff.webp`;
                if (shot.crop !== false) res[`${side}Crop`] = cropFor(d[side], d[`${side}Size`]);
              }
              if (!res.beforeCrop || !res.afterCrop) delete res.beforeCrop, delete res.afterCrop; // crop both or neither
            }
          } catch (e) {
            failures.push(`${card.id} shot ${k} diff: ${e.message}`);
          }
        }
      } finally {
        for (const o of Object.values(open)) await o.page.close().catch(() => {});
        if (rawDir) await fs.rm(rawDir, { recursive: true, force: true });
      }
      res.afterUrl = bases.after + shot.path;
      if (bPath) res.beforeUrl = bases.before + bPath;
      out.shots.push(res);
    }

    for (const [k, anim] of (card.anims ?? []).entries()) {
      const vp = anim.viewport ?? 'mobile';
      const framesDir = await fs.mkdtemp(path.join(os.tmpdir(), 'review-frames-'));
      const file = `img/${slug(manifest.id)}-${slug(card.id)}-anim${k}-${vp}.webp`;
      let page;
      try {
        page = await openPage(cdp, bases.after + anim.path, vp);
        let n = 0;
        const durations = []; // how long each frame shows
        const frame = async (ms) => {
          const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
          await fs.writeFile(path.join(framesDir, `f${String(n++).padStart(3, '0')}.png`), Buffer.from(data, 'base64'));
          durations.push(ms);
        };
        // Played at about half speed, with a pause on each step's key frame (Simon, 20 Dec: too fast to follow).
        for (const st of anim.steps) {
          await runStep(page, st);
          if (st.frame) await frame(anim.hold ?? HOLD_MS);
          for (let f = 0; f < (st.frames ?? 0); f++) {
            await frame(anim.ms ?? FRAME_MS);
            await sleep(st.every ?? 120);
          }
        }
        execFileSync('python3', [
          path.join(HERE, 'frames-to-webp.py'), path.join(outDir, file), framesDir,
          String(anim.width ?? (vp === 'mobile' ? 360 : 960)), String(anim.ms ?? FRAME_MS), JSON.stringify(durations),
        ]);
        out.anims.push({ label: anim.label, viewport: vp, file, path: anim.path, url: bases.after + anim.path, note: anim.note, slow: true });
      } catch (e) {
        failures.push(`${card.id} anim ${k}: ${e.message}`);
        console.warn('  !', e.message);
      } finally {
        await page?.close().catch(() => {});
        await fs.rm(framesDir, { recursive: true, force: true });
      }
    }

    for (const ev of card.evidence ?? []) {
      const r = { label: ev.label };
      for (const side of ['before', 'after']) {
        try {
          r[side] = await probe(cdp, ev[side], bases);
        } catch (e) {
          r[side] = `(failed: ${e.message})`;
          failures.push(`${card.id} evidence ${ev.label} ${side}: ${e.message}`);
        }
      }
      out.evidence.push(r);
    }
    // The manifest's word pairs (titles, meta descriptions, text outside the shots): merged with a
    // found change when it is the same one, so its note shows there, else listed after them.
    for (const t of card.text ?? []) {
      const op = !t.before ? 'added' : !t.after ? 'removed' : 'changed';
      const key = itemKey({ op, before: t.before, after: t.after });
      const it = items.get(key)
        // On a new page the same text was found as new.
        ?? [...items.values()].find((x) => x.op === 'new' && t.after && norm(x.after).includes(norm(t.after)));
      if (it) {
        if (it.op === 'new' && op === 'changed') {
          // Shown as this word diff only when it is the block's one change: every new sentence holds the
          // pair, and with the old wording put back it is on the live site word for word. Otherwise the
          // block stays "new" (all its new sentences shown) with the pair beside it, so nothing is hidden.
          const pa = norm(t.after), pb = norm(t.before);
          const only = !!live && (it.parts ?? []).every((x) => !x.new || (norm(x.t).includes(pa) && live.has(norm(x.t).replace(pa, pb))));
          if (only) {
            const after = norm(it.after);
            Object.assign(it, { op, before: after.replace(pa, pb), after, parts: undefined });
          } else it.pair = { before: t.before, after: t.after };
        }
        it.note = t.note;
        continue;
      }
      items.set(key, { n: items.size + 1, op, before: t.before || undefined, after: t.after || undefined, btn: !!t.button, note: t.note, shots: [] });
    }
    out.items = [...items.values()].sort((a, b) => a.n - b.n);
    out.reused = [...reusedText].filter((t) => HAS_TEXT.test(t));
    if (allText.length) {
      // Counted per sentence over the text in the shots, so the card can say "12 new sentences, 40 reused".
      const parts = allText.flatMap((b) => b.parts).filter((x) => HAS_TEXT.test(x.t));
      out.textCount = { new: parts.filter((x) => x.new).length, reused: parts.filter((x) => !x.new).length };
      out.allText = allText;
    }
    outCards.push(out);
  }
} finally {
  await close();
}

// Link each card to its files in the PR's diff (GitHub anchors are #diff-<sha256 of the path>).
for (const c of outCards) {
  const pr = groups[c.group]?.pr;
  if (!pr) continue;
  c.fileLinks = (c.files ?? []).map((f) => ({ file: f, url: `${pr}/files#diff-${createHash('sha256').update(f).digest('hex')}` }));
  c.prFiles = `${pr}/files`;
}

const data = {
  id: manifest.id,
  title: manifest.title,
  intro: manifest.intro,
  captured: new Date().toISOString(),
  groups: manifest.groups,
  cards: outCards,
};
await fs.writeFile(dataFile, JSON.stringify(data, null, 1));
console.log(`Wrote ${dataFile}${reused ? ` (${reused} cards reused: unchanged since their commit)` : ''}`);
}

// ---------- build the page ----------
// Open to-dos for people (not Claude's) from the public to-do list. Never reads private/.
function parseTodos(md) {
  const out = [];
  const seen = new Set();
  let who = null, note = '';
  for (const line of md.split('\n')) {
    const head = line.match(/^##\s+(.+)/);
    if (head) {
      const title = head[1].trim();
      who = /^claude\b/i.test(title) ? null : title.split(/[:(]/)[0].trim();
      note = title.slice(who?.length ?? 0).replace(/^[\s:]+/, '').replace(/^\((.*)\)$/, '$1');
      continue;
    }
    const m = line.match(/^\s*(?:[-*]|\d+\.)\s+\[( |x|X)\]\s+(.+)/);
    if (!m || !who || m[1] !== ' ') continue; // done items are done
    const text = m[2].replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').trim();
    let id = slug(`${who} ${text.split(/\s+/).slice(0, 6).join(' ')}`).replace(/^-|-$/g, '').slice(0, 60);
    while (seen.has(id)) id += '-2';
    seen.add(id);
    out.push({ id, who, note, text });
  }
  return out;
}

async function buildBoard() {
  const board = (await import(pathToFileURL(path.join(HERE, 'board.mjs')).href)).default;
  const batches = [];
  const cards = [];
  for (const id of board.batches) {
    const f = path.join(outDir, 'batches', `${id}.json`);
    if (!existsSync(f)) {
      failures.push(`batch ${id} is in board.mjs but has no capture yet: run capture.mjs on its manifest`);
      continue;
    }
    const b = JSON.parse(await fs.readFile(f, 'utf8'));
    batches.push({ id: b.id, title: b.title, intro: b.intro, captured: b.captured, groups: b.groups });
    const heads = {};
    for (const g of b.groups) heads[g.id] = await headSha(g);
    const outdated = [];
    for (const c of b.cards) {
      const g = b.groups.find((x) => x.id === c.group);
      const stale = await staleFiles(c, g, heads[c.group]);
      const card = { ...c, batch: b.id };
      if (stale?.length) { card.outdated = stale; outdated.push(c.id); }
      cards.push(card);
    }
    if (outdated.length)
      console.log(`\nBatch ${b.id}: ${outdated.length} card(s) outdated by newer PR commits. Recapture them with:\n  npm run review:capture -- scripts/review/manifests/${b.id}.mjs --only ${outdated.join(',')}`);
  }
  const todosFile = path.join(ROOT, board.todos);
  const todos = existsSync(todosFile) ? parseTodos(await fs.readFile(todosFile, 'utf8')) : [];
  const data = { title: board.title, intro: board.intro, built: new Date().toISOString(), batches, cards, todos };
  await fs.writeFile(path.join(outDir, 'data.json'), JSON.stringify(data, null, 1));
  await fs.copyFile(path.join(HERE, 'page', 'index.html'), path.join(outDir, 'index.html'));
  // Exactly the files the page uses, ready for the publish_files tool.
  const imgs = new Set();
  for (const c of cards) {
    for (const s of c.shots ?? []) for (const k of ['before', 'after', 'beforeDiff', 'afterDiff']) if (s[k]) imgs.add(s[k]);
    for (const a of c.anims ?? []) if (a.file) imgs.add(a.file);
  }
  const files = ['index.html', 'data.json', ...[...imgs].sort()].map((as) => ({ as, path: path.join(outDir, as) }));
  await fs.writeFile(path.join(outDir, 'publish.json'), JSON.stringify(files, null, 1));
  console.log(`\nBuilt ${outDir}: ${batches.length} batch(es), ${cards.length} cards, ${todos.length} to-dos, ${files.length} files to publish (publish.json)`);
}
