// Remembers the visitor's town and keeps them in it while browsing.
// UX only: it never redirects and never changes page content, only link targets.
// Google sees the static HTML, where each town page is its own URL.
import { isTownSlug, type TownSlug } from '../data/towns.ts';
import { localizeHref, withLocationParam } from '../lib/location.ts';

const KEY = 'medidraken:town';

function readTown(): TownSlug | null {
  try {
    const value = localStorage.getItem(KEY);
    return isTownSlug(value) ? value : null;
  } catch {
    return null;
  }
}

function writeTown(town: TownSlug | null) {
  try {
    if (town) localStorage.setItem(KEY, town);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked (private mode etc.): links still work, we just don't remember.
  }
}

const pageTown = document.documentElement.dataset.town;
if (isTownSlug(pageTown)) writeTown(pageTown);

const town = isTownSlug(pageTown) ? pageTown : readTown();

if (town) {
  // Links marked data-no-localize (town switcher, picker, "read more" to the general page) keep their target.
  document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([data-no-localize])').forEach((a) => {
    const href = a.getAttribute('href');
    if (!href) return;
    const next = withLocationParam(localizeHref(href, town), town);
    if (next !== href) a.setAttribute('href', next);
  });
}

// Explicit choice in the switcher/picker: data-set-town="gnesta", or "" for "Alla orter".
document.addEventListener('click', (event) => {
  const el = (event.target as Element | null)?.closest('[data-set-town]');
  if (!el) return;
  const value = el.getAttribute('data-set-town');
  writeTown(isTownSlug(value) ? value : null);
});
