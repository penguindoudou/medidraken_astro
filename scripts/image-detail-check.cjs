#!/usr/bin/env node
// Decides q80 vs q95 for an image: q95 when q80 keeps less than MIN_DETAIL_PERCENT of the no-q version's detail.
// Usage: node scripts/image-detail-check.cjs '<image URL>' [more URLs...]
// Pass the /_image/?href=...&w=... URL an <Image> renders, on the live site or a Cloudflare preview
// (astro preview doesn't use Cloudflare Images). The script fetches it without q and with q=80, at the
// same width, and compares edge energy (Laplacian) plus PSNR.
const sharp = require('sharp');

const MIN_DETAIL_PERCENT = 85;

async function grey(url) {
  const res = await fetch(url, { headers: { Accept: 'image/webp,*/*' } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return sharp(Buffer.from(await res.arrayBuffer())).greyscale().raw().toBuffer({ resolveWithObject: true });
}

function edgeEnergy({ data, info }) {
  const w = info.width;
  let sum = 0, n = 0;
  for (let y = 1; y < info.height - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const l = 4 * data[i] - data[i - 1] - data[i + 1] - data[i - w] - data[i + w];
      sum += l * l; n++;
    }
  return sum / n;
}

(async () => {
  const urls = process.argv.slice(2);
  if (!urls.length) { console.error('Usage: node scripts/image-detail-check.cjs <image URL>...'); process.exit(1); }
  for (const raw of urls) {
    const u = new URL(raw.replace(/&amp;/g, '&'));
    u.searchParams.delete('q');
    const ref = await grey(u.href);
    u.searchParams.set('q', '80');
    const q80 = await grey(u.href);
    let se = 0;
    const n = Math.min(ref.data.length, q80.data.length);
    for (let i = 0; i < n; i++) { const d = ref.data[i] - q80.data[i]; se += d * d; }
    const psnr = se ? 10 * Math.log10((255 * 255) / (se / n)) : Infinity;
    const detail = (100 * edgeEnergy(q80)) / edgeEnergy(ref);
    const name = decodeURIComponent(u.searchParams.get('href') || '').split('/').pop();
    console.log(`${detail < MIN_DETAIL_PERCENT ? 'q95' : 'q80'}  detail ${detail.toFixed(0)}%  PSNR ${psnr.toFixed(1)} dB  w=${u.searchParams.get('w')}  ${name}`);
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
