import type { TownSlug } from '../towns.ts';

// General page path → towns that have a town version at /<town><path>.
// One file per section so parallel section worktrees never edit the same list.
export const behandling: Record<string, TownSlug[]> = {
  '/behandling/akupunktur/': ['nykoping', 'gnesta', 'oxelosund'],
};
