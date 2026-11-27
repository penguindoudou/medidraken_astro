// Pure helpers for town-prefixed URLs. No Astro imports, so they run in the browser
// (location-preference script) and in plain node tests.
import { isTownSlug, type TownSlug } from '../data/towns.ts';
import { localizedPages } from '../data/localized-pages.ts';

type Registry = Record<string, readonly TownSlug[]>;

/** Ensure a path ends with "/" unless it points at a file (has an extension). */
function withTrailingSlash(path: string): string {
  if (path.endsWith('/')) return path;
  const last = path.slice(path.lastIndexOf('/') + 1);
  return last.includes('.') ? path : `${path}/`;
}

/** Split "?query#hash" off an href. */
function splitSuffix(href: string): { path: string; suffix: string } {
  const i = href.search(/[?#]/);
  return i === -1 ? { path: href, suffix: '' } : { path: href.slice(0, i), suffix: href.slice(i) };
}

/** "/gnesta/behandling/akupunktur/" → { town: "gnesta", basePath: "/behandling/akupunktur/" }. */
export function splitTownPath(pathname: string): { town: TownSlug | null; basePath: string } {
  const path = withTrailingSlash(pathname);
  const match = path.match(/^\/([^/]+)(\/.*)$/);
  if (match && isTownSlug(match[1])) return { town: match[1], basePath: match[2] };
  return { town: null, basePath: path };
}

/** Towns that have a town version of this general page. */
export function townsFor(basePath: string, registry: Registry = localizedPages): TownSlug[] {
  return [...(registry[withTrailingSlash(basePath)] ?? [])];
}

export function townHref(basePath: string, town: TownSlug): string {
  return `/${town}${withTrailingSlash(basePath)}`;
}

export function hubHref(town: TownSlug): string {
  return `/${town}/`;
}

/**
 * Point an internal link at the town version of its page when one exists.
 * Links that are external, already town-prefixed, or have no town version are returned unchanged.
 */
export function localizeHref(href: string, town: TownSlug | null, registry: Registry = localizedPages): string {
  if (!town || !href.startsWith('/') || href.startsWith('//')) return href;
  const { path, suffix } = splitSuffix(href);
  const { town: linkTown, basePath } = splitTownPath(path);
  if (linkTown) return href;
  if (!(registry[basePath] ?? []).includes(town)) return href;
  return townHref(basePath, town) + suffix;
}

/** Add ?location=<town> to links to the contact form so it preselects the clinic. */
export function withLocationParam(href: string, town: TownSlug | null): string {
  if (!town) return href;
  const { path, suffix } = splitSuffix(href);
  if (withTrailingSlash(path) !== '/kontakt/') return href;
  const hashIndex = suffix.indexOf('#');
  const query = hashIndex === -1 ? suffix : suffix.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : suffix.slice(hashIndex);
  const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
  if (params.has('location')) return href;
  params.set('location', town);
  return `${path}?${params.toString()}${hash}`;
}

/** Booking link to the contact form, preselecting subject and (optionally) the clinic. */
export function bookingHref(opts: { subject?: string; sub?: string; town?: TownSlug | null }): string {
  const params = new URLSearchParams();
  if (opts.subject) params.set('subject', opts.subject);
  if (opts.subject && opts.sub) params.set('sub', opts.sub);
  if (opts.town) params.set('location', opts.town);
  const query = params.toString();
  return `/kontakt/${query ? `?${query}` : ''}#tidsbokning`;
}
