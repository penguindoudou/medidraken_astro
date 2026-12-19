#!/usr/bin/env node
// Before/after captures for a review batch.
//
//   node scripts/review/capture.mjs scripts/review/manifests/<batch>.mjs [--only id1,id2] [--out dir]
//
// Reads a manifest (see README.md), drives the system Chrome over the DevTools
// protocol (no npm dependencies), and writes to _review/review-page/<batch>/:
//   img/*.webp    cropped before/after screenshots and animated recordings
//   data.json     cards + image paths + evidence (headers, titles, in-page checks)
//   index.html    the review page (copied from scripts/review/page/index.html)
// Publish that folder as an artifact. --only re-captures some cards and keeps the rest.
// One Chrome at a time; it is closed at the end, also on errors.

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VIEWPORTS = {
  mobile: { width: 375, height: 812, deviceScaleFactor: 2, mobile: true },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- args ----------
const args = process.argv.slice(2);
const manifestPath = args.find((a) => !a.startsWith('--'));
if (!manifestPath) {
  console.error('usage: capture.mjs <manifest.mjs> [--only id,id] [--out dir]');
  process.exit(1);
}
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = opt('--only')?.split(',');
const manifest = (await import(pathToFileURL(path.resolve(manifestPath)).href)).default;
const outDir = path.resolve(opt('--out') ?? `_review/review-page/${manifest.id}`);
const imgDir = path.join(outDir, 'img');
await fs.mkdir(imgDir, { recursive: true });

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
  const close = async () => {
    try { ws.close(); } catch {}
    proc.kill('SIGTERM');
    await sleep(300);
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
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

// Outline what changed, so the eye lands on it: mark: [{selector, text?, nth?, all?}].
// Inline styles, since a CSP may block a <style> tag.
async function markChanged(page, marks) {
  let n = 0;
  for (const m of marks ?? []) {
    n += await page.eval(`(()=>{const els=${m.all ? findAllJs(m) : `[${findJs(m)}].filter(Boolean)`};
      for(const e of els){e.style.setProperty('transition','none','important');
        e.style.setProperty('outline','3px solid #e6007e','important');
        e.style.setProperty('outline-offset','4px','important');}
      return els.length})()`);
  }
  if (n) await sleep(150); // let the outline paint before the shot
  return n;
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

async function screenshot(page, clip, file, quality = 78) {
  const { data } = await page.send('Page.captureScreenshot', {
    format: 'webp', quality, clip: { ...clip, scale: 1 }, captureBeyondViewport: true,
  });
  await fs.writeFile(file, Buffer.from(data, 'base64'));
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

// ---------- main ----------
const dataFile = path.join(outDir, 'data.json');
const prev = existsSync(dataFile) ? JSON.parse(await fs.readFile(dataFile, 'utf8')) : { cards: [] };
const prevById = new Map(prev.cards.map((c) => [c.id, c]));
const groups = Object.fromEntries(manifest.groups.map((g) => [g.id, g]));
const { cdp, close } = await launch();
const failures = [];
const outCards = [];
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

try {
  for (const [i, card] of manifest.cards.entries()) {
    if (only && !only.includes(card.id)) {
      // Keep the old captures, but take titles, tags and texts fresh from the manifest.
      const old = prevById.get(card.id) ?? {};
      outCards.push({ ...card, shots: old.shots ?? [], anims: old.anims ?? [], evidence: old.evidence ?? [] });
      continue;
    }
    console.log(`[${i + 1}/${manifest.cards.length}] ${card.id}`);
    const g = groups[card.group];
    const bases = { before: g.before ?? manifest.before, after: g.after };
    const out = { ...card, shots: [], anims: [], evidence: [] };

    for (const [k, shot] of (card.shots ?? []).entries()) {
      const vp = shot.viewport ?? 'mobile';
      const res = { label: shot.label, viewport: vp, note: shot.note, marked: !!(shot.mark || shot.before?.mark || shot.after?.mark) };
      const sides = [['after', shot.path]];
      const bPath = shot.beforePath === undefined ? shot.path : shot.beforePath;
      if (bPath) sides.unshift(['before', bPath]);
      for (const [side, p] of sides) {
        const spec = { ...shot, ...(shot[side] ?? {}) }; // per-side overrides: before:{selector,...}
        const file = `img/${slug(card.id)}-${k}-${vp}-${side}.webp`;
        let page;
        try {
          page = await openPage(cdp, bases[side] + p, vp);
          for (const st of spec.steps ?? []) await runStep(page, st);
          // e.g. fixed bars that would float over a crop. Inline styles, since a CSP may block a <style> tag.
          if (manifest.hideInShots?.length)
            await page.eval(`document.querySelectorAll(${JSON.stringify(manifest.hideInShots.join(','))})
              .forEach((e) => e.style.setProperty('display', 'none', 'important'))`);
          if (spec.mark && !(await markChanged(page, spec.mark))) failures.push(`${card.id} shot ${k} ${side}: no element to mark`);
          await screenshot(page, await clipFor(page, spec), path.join(outDir, file), spec.quality);
          res[side] = file;
        } catch (e) {
          failures.push(`${card.id} shot ${k} ${side}: ${e.message}`);
          console.warn('  !', e.message);
        } finally {
          await page?.close().catch(() => {});
        }
      }
      res.afterUrl = bases.after + shot.path;
      if (bPath) res.beforeUrl = bases.before + bPath;
      out.shots.push(res);
    }

    for (const [k, anim] of (card.anims ?? []).entries()) {
      const vp = anim.viewport ?? 'mobile';
      const framesDir = await fs.mkdtemp(path.join(os.tmpdir(), 'review-frames-'));
      const file = `img/${slug(card.id)}-anim${k}-${vp}.webp`;
      let page;
      try {
        page = await openPage(cdp, bases.after + anim.path, vp);
        let n = 0;
        const frame = async () => {
          const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
          await fs.writeFile(path.join(framesDir, `f${String(n++).padStart(3, '0')}.png`), Buffer.from(data, 'base64'));
        };
        for (const st of anim.steps) {
          await runStep(page, st);
          if (st.frame) await frame();
          for (let f = 0; f < (st.frames ?? 0); f++) {
            await frame();
            await sleep(st.every ?? 120);
          }
        }
        execFileSync('python3', [
          path.join(HERE, 'frames-to-webp.py'), path.join(outDir, file), framesDir,
          String(anim.width ?? (vp === 'mobile' ? 360 : 960)), String(anim.ms ?? 140),
        ]);
        out.anims.push({ label: anim.label, viewport: vp, file, url: bases.after + anim.path, note: anim.note });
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
await fs.copyFile(path.join(HERE, 'page', 'index.html'), path.join(outDir, 'index.html'));
console.log(`\nWrote ${outDir}`);
if (failures.length) {
  console.log(`\n${failures.length} capture(s) failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 2;
}
