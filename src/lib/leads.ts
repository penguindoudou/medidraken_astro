import { env as workerEnv } from 'cloudflare:workers';

// Lead counting in Workers Analytics Engine (dataset `medidraken_leads`, binding LEADS in wrangler.jsonc).
// One row per event: no cookies, no IP, nothing about the person. `npm run leads` reads it.
// Columns: blob1 event, blob2 page path, blob3 town, blob4 detail (form id, or which phone/email was clicked),
// blob5 the site's own host, so preview builds (which share the dataset) can be left out of the counts.
export const LEAD_EVENTS = ['form_sent', 'form_flagged', 'form_blocked', 'tel_click', 'mail_click'] as const;
export type LeadEvent = (typeof LEAD_EVENTS)[number];

export const TOWNS = ['nykoping', 'gnesta', 'oxelosund'] as const;

interface AnalyticsEngineDataset {
  writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void;
}

// A page path we are willing to store ('(direkt)' when the browser gave none): our own paths only, no query string, bounded length.
export function cleanPath(value: unknown): string {
  const path = String(value ?? '');
  if (path === '') return '(direkt)';
  return /^\/[a-z0-9/_-]{0,150}$/i.test(path) ? path.toLowerCase() : '(okänd)';
}

// A town from the path's first segment (/nykoping/…), else the given hint if it is a town, else 'ingen'.
export function townFor(path: string, hint?: unknown): string {
  const first = path.split('/')[1];
  if ((TOWNS as readonly string[]).includes(first)) return first;
  const h = String(hint ?? '');
  if ((TOWNS as readonly string[]).includes(h) || h === 'flera') return h;
  return 'ingen';
}

export function countLead(event: LeadEvent, page: string, town: string, detail: string, host: string): void {
  const dataset = (workerEnv as Record<string, unknown> | undefined)?.LEADS as AnalyticsEngineDataset | undefined;
  if (import.meta.env.DEV) console.log('[leads]', { event, page, town, detail, host, binding: Boolean(dataset) });
  try {
    dataset?.writeDataPoint({ blobs: [event, page, town, detail.slice(0, 40), host.slice(0, 80)], doubles: [1], indexes: [event] });
  } catch (e) {
    console.error('Lead count failed:', e);
  }
}
