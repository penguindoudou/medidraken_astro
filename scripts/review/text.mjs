// Text changes for the review page (used by capture.mjs): what words a visitor sees differently.
//
// - textJs(clip): page script returning the visible text blocks of the whole page, each flagged
//   inClip when it lies in the shot. A block is the text of one non-inline element (a paragraph,
//   heading, button, list item); hidden text (display:none, sr-only, clipped away) is left out.
// - diffText(before, after): blocks matched across the WHOLE page, so text that only moved is not
//   reported; then reported only where it touches the shot. Unmatched blocks pair up when their
//   words are similar ("changed"), else they are "added" or "removed". Buttons pair by order.
// - newText(after, corpus): for a new page with no before, each block's sentences are checked against
//   the live site's text: sentences found nowhere on it are "new", the rest "reused".
// - prodCorpus(base, file): the live site's text, from its sitemap, cached for a day.
// - drawJs(marks): numbered outlines on the page (green: new or changed text, red: removed, pink: design).

import fs from 'node:fs/promises';

export const COLORS = { added: '#15803d', changed: '#15803d', new: '#15803d', removed: '#c81e1e', design: '#e6007e' };

export const textJs = (clip) => `(()=>{
  const clip=${JSON.stringify(clip ?? null)};
  const cs=new Map(), style=(e)=>{let s=cs.get(e);if(!s){s=getComputedStyle(e);cs.set(e,s);}return s;};
  const inline=(e)=>/^(inline|contents)$/.test(style(e).display);
  const blockOf=(e)=>{while(e&&e!==document.body&&inline(e))e=e.parentElement;return e||document.body;};
  // The part of a rect that ancestors with overflow or clip leave visible (sr-only text ends up empty).
  const visiblePart=(e,r)=>{let [x0,y0,x1,y1]=r;
    for(let a=e;a&&a!==document.documentElement;a=a.parentElement){const s=style(a);
      if(s.overflowX!=='visible'||s.overflowY!=='visible'||(s.clip&&s.clip!=='auto')||s.clipPath!=='none'){
        const b=a.getBoundingClientRect();
        if(s.clip&&/rect\\(0(px)?,?\\s*0(px)?,?\\s*0(px)?,?\\s*0(px)?\\)/.test(s.clip))return null;
        x0=Math.max(x0,b.left);y0=Math.max(y0,b.top);x1=Math.min(x1,b.right);y1=Math.min(y1,b.bottom);
        if(x1-x0<3||y1-y0<3)return null;}
      if(s.position==='fixed')break;}
    return [x0,y0,x1,y1];};
  const isBtn=(b)=>{if(b.closest('button,[role=button],input[type=submit]'))return true;
    const a=b.closest('a');if(!a)return false;const s=style(a),r=a.getBoundingClientRect();
    const bg=!/rgba\\(0, 0, 0, 0\\)|transparent/.test(s.backgroundColor);
    const border=parseFloat(s.borderTopWidth)>0&&s.borderTopStyle!=='none'&&!/rgba\\(0, 0, 0, 0\\)/.test(s.borderTopColor);
    return (bg||border)&&r.height<90&&a.textContent.trim().length<=60;};
  const blocks=new Map(), range=document.createRange();
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:(n)=>n.data.trim()?1:2});
  for(let n;(n=w.nextNode());){const p=n.parentElement;
    if(!p||p.closest('script,style,noscript,template,title'))continue;
    if(p.checkVisibility&&!p.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
    range.selectNodeContents(n);
    const rs=[...range.getClientRects()].filter((r)=>r.width>2&&r.height>2).map((r)=>visiblePart(p,[r.left,r.top,r.right,r.bottom])).filter(Boolean);
    if(!rs.length)continue;
    const b=blockOf(p);let e=blocks.get(b);if(!e)blocks.set(b,e={t:'',r:null,el:b});
    e.t+=n.data;
    for(const r of rs){const d=[r[0]+scrollX,r[1]+scrollY,r[2]+scrollX,r[3]+scrollY];
      e.r=e.r?[Math.min(e.r[0],d[0]),Math.min(e.r[1],d[1]),Math.max(e.r[2],d[2]),Math.max(e.r[3],d[3])]:d;}}
  const out=[];
  for(const e of blocks.values()){const t=e.t.replace(/\\s+/g,' ').trim();if(!t)continue;
    const inClip=!clip||(e.r[1]<clip.y+clip.height&&e.r[3]>clip.y&&e.r[0]<clip.x+clip.width&&e.r[2]>clip.x);
    out.push({t,btn:isBtn(e.el),r:e.r.map(Math.round),inClip});}
  return out;})()`;

const words = (s) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function similarity(a, b) {
  const A = words(a), B = words(b);
  if (!A.length || !B.length) return 0;
  const dp = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--)
    for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  return (2 * dp[0][0]) / (A.length + B.length);
}
export const SIMILAR = 0.5;

// Items: {op, before?, after?, btn, rb: [rects on before], ra: [rects on after]}, the same text grouped.
export function diffText(before, after) {
  const left = new Map(); // text -> before blocks not yet matched
  for (const b of before) (left.get(b.t) ?? left.set(b.t, []).get(b.t)).push(b);
  const ua = [];
  for (const a of after) {
    const m = left.get(a.t);
    if (m?.length) m.shift(); else ua.push(a);
  }
  const ub = [...left.values()].flat().sort((x, y) => x.r[1] - y.r[1] || x.r[0] - y.r[0]);
  // Pair similar blocks, most similar first; only pairs where one side is in the shot matter.
  const pairs = [];
  for (const a of ua) for (const b of ub) {
    if (!a.inClip && !b.inClip) continue;
    const s = similarity(a.t, b.t);
    if (s >= SIMILAR) pairs.push([s, a, b]);
  }
  pairs.sort((x, y) => y[0] - x[0]);
  const usedA = new Set(), usedB = new Set(), raw = [];
  for (const [, a, b] of pairs) {
    if (usedA.has(a) || usedB.has(b)) continue;
    usedA.add(a); usedB.add(b);
    raw.push({ op: 'changed', before: b.t, after: a.t, btn: a.btn || b.btn, a, b });
  }
  // Buttons in the shot that changed wording completely: pair them in reading order.
  const btnA = ua.filter((a) => !usedA.has(a) && a.btn && a.inClip), btnB = ub.filter((b) => !usedB.has(b) && b.btn && b.inClip);
  for (let i = 0; i < Math.min(btnA.length, btnB.length); i++) {
    usedA.add(btnA[i]); usedB.add(btnB[i]);
    raw.push({ op: 'changed', before: btnB[i].t, after: btnA[i].t, btn: true, a: btnA[i], b: btnB[i] });
  }
  for (const a of ua) if (!usedA.has(a) && a.inClip) raw.push({ op: 'added', after: a.t, btn: a.btn, a });
  for (const b of ub) if (!usedB.has(b) && b.inClip) raw.push({ op: 'removed', before: b.t, btn: b.btn, b });
  return group(raw.filter((x) => (x.a?.inClip || x.b?.inClip)));
}

function group(raw) {
  const by = new Map();
  // Reading order: by position on the after page, removed text by its place on the before page.
  raw.sort((x, y) => (x.a ?? x.b).r[1] - (y.a ?? y.b).r[1]);
  for (const x of raw) {
    const key = itemKey(x);
    let it = by.get(key);
    if (!it) by.set(key, (it = { op: x.op, before: x.before, after: x.after, parts: x.parts, btn: x.btn, ra: [], rb: [] }));
    if (x.a?.inClip) it.ra.push(x.a.r);
    if (x.b?.inClip) it.rb.push(x.b.r);
  }
  // Text with no letters (an arrow, a dot between links, a step number) is decoration, not wording.
  return [...by.values()].filter((it) => /\p{L}/u.test(`${it.before ?? ''} ${it.after ?? ''}`));
}
export const itemKey = (x) => `${x.op === 'new' ? 'new' : x.op}|${norm(x.before ?? '')}|${norm(x.after ?? '')}`;

// Lower case, letters and digits only: "Hur Fungerar Akupunktur?" and "hur fungerar akupunktur" are the same sentence.
export const norm = (s) => String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const sentences = (t) => t.split(/(?<=[.!?…])\s+(?=[\p{Lu}\p{N}"“(])/u).filter((s) => s.trim());

export function newText(after, corpus) {
  const raw = [], reused = [];
  for (const a of after) {
    if (!a.inClip) continue;
    const parts = sentences(a.t).map((s) => ({ t: s, new: !!norm(s) && !corpus.includes(norm(s)) }));
    if (parts.some((p) => p.new)) raw.push({ op: 'new', after: a.t, parts, btn: a.btn, a });
    else reused.push(a.t);
  }
  return { items: group(raw), reused };
}

// ---------- the live site's text ----------
const decodeEntities = (s) => s
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&rarr;/g, '→').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—');
export const htmlText = (html) => decodeEntities(
  (html.match(/<body[\s\S]*<\/body>/i)?.[0] ?? html)
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' '));

// Every page in the live sitemap, as normalized text joined by newlines (never matched across pages).
export async function prodCorpus(base, cacheFile, log = console.log) {
  try {
    const c = JSON.parse(await fs.readFile(cacheFile, 'utf8'));
    if (c.base === base && Date.now() - Date.parse(c.at) < 24 * 3600 * 1000) return c.text;
  } catch {}
  const get = async (u) => { const r = await fetch(u, { headers: { 'user-agent': 'medidraken-review-capture' } }); if (!r.ok) throw new Error(`${r.status} for ${u}`); return r.text(); };
  const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  let urls = [];
  for (const sm of locs(await get(`${base}/sitemap-index.xml`))) urls.push(...locs(await get(sm)));
  urls = [...new Set([`${base}/`, ...urls])];
  log(`Reading the live site's text (${urls.length} pages) to tell new text from reused text…`);
  const texts = [];
  for (let i = 0; i < urls.length; i += 6)
    texts.push(...(await Promise.all(urls.slice(i, i + 6).map((u) => get(u).then((h) => norm(htmlText(h)), () => '')))));
  const text = texts.filter(Boolean).join('\n');
  await fs.writeFile(cacheFile, JSON.stringify({ base, at: new Date().toISOString(), pages: urls.length, text }));
  return text;
}

// Numbered outlines, drawn as boxes over the page (inline styles: a CSP may block <style>).
// marks: [{r:[x0,y0,x1,y1]} | {selector,text?,nth?,all?}, color, n?]; returns how many boxes each mark drew.
export const drawJs = (marks, clip, findAllJs) => `(()=>{
  const clip=${JSON.stringify(clip)};let drawn=0;
  const box=(r,color,n)=>{const pad=4,d=document.createElement('div');
    const set=(el,o)=>{for(const[k,v]of Object.entries(o))el.style.setProperty(k,v,'important');};
    set(d,{position:'absolute',left:(r[0]-pad)+'px',top:(r[1]-pad)+'px',width:(r[2]-r[0]+2*pad)+'px',height:(r[3]-r[1]+2*pad)+'px',
      border:'3px solid '+color,'border-radius':'6px','z-index':'2147483646','pointer-events':'none','box-sizing':'border-box',margin:'0',background:'transparent'});
    document.documentElement.appendChild(d);drawn++;
    if(n==null)return;const b=document.createElement('div');b.textContent=String(n);
    // Left of the box when there is room, else right of it, else just above it: never over the text.
    const left=r[0]-pad-28>=clip.x+2, right=r[2]+pad+28<=clip.x+clip.width-2;
    const x=left?r[0]-pad-28:right?r[2]+pad+4:Math.max(clip.x+2,Math.min(r[0]-pad,clip.x+clip.width-26));
    const y=Math.max(clip.y+2,left||right?r[1]-pad:r[1]-pad-26);
    set(b,{position:'absolute',left:x+'px',top:y+'px','min-width':'24px',height:'24px',padding:'0 5px','border-radius':'12px',background:color,color:'#fff',
      font:'700 14px/24px system-ui,sans-serif','text-align':'center','z-index':'2147483647','pointer-events':'none','box-sizing':'border-box',
      'box-shadow':'0 0 0 2px #fff',margin:'0','letter-spacing':'0'});
    document.documentElement.appendChild(b);};
  const marks=${JSON.stringify(marks)};
  const finders=[${marks.map((m) => (m.selector ? `()=>{const all=${findAllJs(m)};return ${m.all ? 'all' : `[all[${m.nth ?? 0}]].filter(Boolean)`}}` : 'null')).join(',')}];
  return marks.map((m,i)=>{
    if(m.r){box(m.r,m.color,m.n);return 1;}
    const els=finders[i]();
    for(const e of els){const q=e.getBoundingClientRect();box([q.left+scrollX,q.top+scrollY,q.right+scrollX,q.bottom+scrollY],m.color,m.n);}
    return els.length;
  });})()`;
