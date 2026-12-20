// Turns raw DataForSEO results into the compact shape stored in the snapshot.

export const OUR_DOMAIN = 'medidraken.com';

export function isOurs(entry) {
  return Boolean(
    (entry.domain && entry.domain.replace(/^www\./, '').endsWith(OUR_DOMAIN)) ||
    (entry.title && /medidraken/i.test(entry.title))
  );
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

/** "https://www.bokadirekt.se › gua-sha-massage › nykoping" → best-guess URL (used only if goto can't be resolved). */
export function urlFromBreadcrumb(breadcrumb) {
  if (!breadcrumb) return null;
  const parts = breadcrumb.split('›').map(s => s.trim()).filter(Boolean);
  if (!parts[0]?.startsWith('http')) return null;
  const path = parts.slice(1).filter(p => p !== '...' && !/\s/.test(p));
  return [parts[0].replace(/\/$/, ''), ...path].join('/');
}

export function isGoto(url) {
  return /^https?:\/\/(www\.)?google\.[a-z.]+\/goto\?/.test(url || '');
}

/**
 * Resolves a google.com/goto redirect with one request (no redirect follow).
 * Returns the target URL, or null if Google didn't answer with a redirect.
 */
export async function resolveGoto(url) {
  let next = url.replace(/^https?:\/\/google\./, 'https://www.google.');
  for (let hop = 0; hop < 3; hop++) {
    const res = await fetch(next, {
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0 (serp-tracker)' },
      signal: AbortSignal.timeout(10_000),
    });
    const loc = res.headers.get('location');
    if (!loc || res.status < 300 || res.status >= 400) return null;
    if (!isGoto(loc)) return loc;
    next = loc;
  }
  return null;
}

/** Runs fn over items with at most `limit` in flight. */
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

/** Organic result → { organic: [...top N], localPack: [...], features: [...] } with goto links still unresolved. */
export function parseOrganic(result, maxRank = 20) {
  const items = result?.items ?? [];
  const organic = items
    .filter(it => it.type === 'organic' && it.rank_group <= maxRank)
    .map(it => ({
      rank: it.rank_group,
      rankAbsolute: it.rank_absolute,
      title: it.title,
      url: it.url,
      domain: isGoto(it.url) ? hostOf(urlFromBreadcrumb(it.breadcrumb)) : (it.domain || '').replace(/^www\./, ''),
      breadcrumb: it.breadcrumb ?? null,
    }));
  const localPack = items
    .filter(it => it.type === 'local_pack')
    .map(it => ({
      rank: it.rank_group,
      title: it.title,
      domain: it.domain && !/google\./.test(it.domain) ? it.domain.replace(/^www\./, '') : null,
      rating: it.rating?.value ?? null,
      votes: it.rating?.votes_count ?? null,
      cid: it.cid ?? null,
    }));
  const features = [...new Set(items.map(it => it.type))].filter(t => t !== 'organic');
  return { organic, localPack, features };
}

/** Maps result → [{ rank, title, category, rating, votes, domain, address, cid }]. */
export function parseMaps(result) {
  return (result?.items ?? [])
    .filter(it => it.type === 'maps_search')
    .map(it => ({
      rank: it.rank_group,
      title: it.title,
      category: it.category ?? null,
      rating: it.rating?.value ?? null,
      votes: it.rating?.votes_count ?? null,
      domain: it.domain ? it.domain.replace(/^www\./, '') : null,
      address: it.address ?? null,
      cid: it.cid ?? null,
    }));
}

/**
 * Replaces goto links with real URLs. By default only links whose breadcrumb points at our own domain are
 * resolved (a few requests a run, spaced out): Google starts answering with a JS page after a burst of these
 * requests, from the IP this runs from. Others keep the breadcrumb guess (host + visible path).
 * all: true resolves every goto link.
 */
export async function resolveOrganicUrls(organic, { all = false, gapMs = 1500 } = {}) {
  let resolved = 0, fallback = 0;
  for (const r of organic) {
    if (!isGoto(r.url)) { r.urlSource = 'direct'; continue; }
    const guess = urlFromBreadcrumb(r.breadcrumb);
    if (all || isOurs({ domain: hostOf(guess) })) {
      let target = null;
      try { target = await resolveGoto(r.url); } catch { /* network/timeout → fallback */ }
      await new Promise(res => setTimeout(res, gapMs));
      if (target) { r.url = target; r.urlSource = 'goto'; r.domain = hostOf(target); resolved++; continue; }
    }
    r.url = guess; r.urlSource = 'breadcrumb'; fallback++;
  }
  return { resolved, fallback };
}

/** Our best organic rank, local-pack rank and maps rank in one record. */
export function ourPositions(rec) {
  const org = rec.organic?.find(isOurs);
  const pack = rec.localPack?.find(isOurs);
  const map = rec.maps?.find(isOurs);
  return {
    organic: org ? org.rank : null,
    organicUrl: org ? org.url : null,
    pack: pack ? pack.rank : null,
    maps: map ? map.rank : null,
  };
}
