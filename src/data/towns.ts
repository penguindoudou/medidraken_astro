// Town slugs and display names. No imports, so it is safe to use in client scripts and node tests.
// Order = priority (Nyköping > Gnesta > Oxelösund) and is the order towns are listed everywhere.

export const TOWN_SLUGS = ['nykoping', 'gnesta', 'oxelosund'] as const;

export type TownSlug = (typeof TOWN_SLUGS)[number];

export const TOWN_NAMES: Record<TownSlug, string> = {
  nykoping: 'Nyköping',
  gnesta: 'Gnesta',
  oxelosund: 'Oxelösund',
};

export function isTownSlug(value: unknown): value is TownSlug {
  return typeof value === 'string' && (TOWN_SLUGS as readonly string[]).includes(value);
}
