import type { TownSlug } from './towns.ts';
import { behandling } from './localized/behandling.ts';

// Registry of pages that have town versions. To localize a new section, add a file in
// ./localized/ and spread it here (one line per section).
export const localizedPages: Record<string, TownSlug[]> = {
  ...behandling,
};
