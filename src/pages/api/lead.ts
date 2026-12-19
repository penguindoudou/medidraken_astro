import type { APIRoute } from 'astro';
import { siteConfig } from '../../data/site.ts';
import { cleanPath, countLead, townFor } from '../../lib/leads.ts';

export const prerender = false;

// Business numbers and address only: the visitor's own details are never sent here.
const KNOWN_TARGETS = new Map<string, string>([
  [siteConfig.phones.linnea.clean, 'linnea'],
  [siteConfig.phones.johannes.clean, 'johannes'],
  [siteConfig.email, 'info'],
]);

// Receives the click beacons from src/components/LeadClicks.astro.
export const POST: APIRoute = async ({ request, url }) => {
  // Same-site beacons only; anything else is dropped without counting.
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== url.host) return new Response(null, { status: 204 });

  let body: Record<string, unknown> = {};
  try {
    const text = await request.text();
    if (text.length <= 500) body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const event = body.type === 'tel' ? 'tel_click' : body.type === 'mail' ? 'mail_click' : null;
  if (!event) return new Response(null, { status: 400 });

  const page = cleanPath(body.page);
  countLead(event, page, townFor(page, body.town), KNOWN_TARGETS.get(String(body.target ?? '')) ?? 'annan', url.host);
  return new Response(null, { status: 204 });
};
