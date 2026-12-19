// Prints lead counts (form sends, phone and email clicks) for the last N days, per page and per town.
// Reads Workers Analytics Engine (dataset medidraken_leads, written by src/lib/leads.ts).
// Needs CLOUDFLARE_LEADS_TOKEN (an API token with "Account Analytics: Read") in .env or the environment.
// Usage: npm run leads            (30 days)
//        npm run leads -- 90      (90 days)
import 'dotenv/config';

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '8de81d22b871621caa90f568d8fb4b2b';
const TOKEN = process.env.CLOUDFLARE_LEADS_TOKEN;
// Only the live site: preview builds write to the same dataset. LEADS_HOST=all includes every host.
const HOST = process.env.LEADS_HOST || 'www.medidraken.com';
const DAYS = Math.max(1, Math.min(90, Number(process.argv[2]) || 30)); // Analytics Engine keeps 90 days.

if (!TOKEN) {
  console.error('Missing CLOUDFLARE_LEADS_TOKEN. Create a token at https://dash.cloudflare.com/profile/api-tokens');
  console.error('with the permission "Account > Account Analytics > Read", then add CLOUDFLARE_LEADS_TOKEN=... to .env.');
  process.exit(1);
}

const LABELS = {
  form_sent: 'Formulär skickat',
  form_flagged: 'Formulär, möjlig spam',
  form_blocked: 'Formulär, stoppad spam',
  tel_click: 'Klick på telefon',
  mail_click: 'Klick på e-post',
};
const EVENTS = Object.keys(LABELS);

const sql = `
  SELECT blob1 AS event, blob2 AS page, blob3 AS town, SUM(_sample_interval) AS n
  FROM medidraken_leads
  WHERE timestamp > NOW() - INTERVAL '${DAYS}' DAY${HOST === 'all' ? '' : ` AND blob5 = '${HOST.replace(/[^a-z0-9.-]/gi, '')}'`}
  GROUP BY event, page, town
  FORMAT JSON`;

const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/analytics_engine/sql`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${TOKEN}` },
  body: sql,
});
const text = await response.text();
if (!response.ok) {
  // A dataset that has never been written to does not exist yet.
  if (/unknown table|does not exist/i.test(text)) {
    console.log(`No leads counted yet (the dataset is created by the first event after deploy).`);
    process.exit(0);
  }
  console.error(`Analytics Engine query failed (${response.status}): ${text}`);
  process.exit(1);
}

const rows = JSON.parse(text).data.map((r) => ({ ...r, n: Number(r.n) }));

function table(title, key) {
  const groups = new Map();
  for (const r of rows) {
    const g = groups.get(r[key]) ?? Object.fromEntries(EVENTS.map((e) => [e, 0]));
    g[r.event] = (g[r.event] ?? 0) + r.n;
    groups.set(r[key], g);
  }
  const sorted = [...groups].sort(
    ([, a], [, b]) => b.form_sent + b.tel_click + b.mail_click - (a.form_sent + a.tel_click + a.mail_click),
  );
  const short = { form_sent: 'Skickat', form_flagged: 'Spam?', form_blocked: 'Stoppad', tel_click: 'Tel', mail_click: 'E-post' };
  const width = Math.max(title.length, ...sorted.map(([name]) => name.length));
  console.log(`\n${title.padEnd(width)}  ${EVENTS.map((e) => short[e].padStart(8)).join('')}`);
  console.log('-'.repeat(width + 2 + 8 * EVENTS.length));
  for (const [name, g] of sorted) console.log(`${name.padEnd(width)}  ${EVENTS.map((e) => String(g[e]).padStart(8)).join('')}`);
}

console.log(`Leads on ${HOST === 'all' ? 'all hosts' : HOST}, last ${DAYS} days (no personal data; page = where the visitor was, or came from for forms)`);
if (rows.length === 0) {
  console.log('\nNo events in this period.');
} else {
  const totals = Object.fromEntries(EVENTS.map((e) => [e, rows.filter((r) => r.event === e).reduce((s, r) => s + r.n, 0)]));
  for (const e of EVENTS) console.log(`  ${LABELS[e].padEnd(24)} ${totals[e]}`);
  table('Ort', 'town');
  table('Sida', 'page');
}
