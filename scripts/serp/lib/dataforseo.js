// Minimal DataForSEO client for the SERP API (Google organic + Google Maps).
// Credentials: DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD in the environment (or .env).

const API = 'https://api.dataforseo.com/v3';

function authHeader() {
  const login = process.env.DATAFORSEO_LOGIN;
  const password = process.env.DATAFORSEO_PASSWORD;
  if (!login || !password) {
    throw new Error('DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD are not set (source ~/.config/secrets.env or add them to .env).');
  }
  return 'Basic ' + Buffer.from(`${login}:${password}`).toString('base64');
}

async function call(method, endpoint, body) {
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`DataForSEO ${endpoint}: HTTP ${res.status}`);
  const json = await res.json();
  if (json.status_code !== 20000) throw new Error(`DataForSEO ${endpoint}: ${json.status_code} ${json.status_message}`);
  return json;
}

/** Account balance in USD (free call). */
export async function getBalance() {
  const json = await call('GET', '/appendix/user_data');
  return json.tasks[0].result[0].money.balance;
}

/**
 * Builds the API task for one job.
 * job: { kind: 'organic'|'maps', keyword, depth, device, tag, lat?, lng? }
 * Organic runs at country level (Sweden): city-level locations, by coordinates or by city name, returned
 * distorted results in tests on 2026-12-19 (deep pages and look-alike towns such as Oxie for "massage oxelösund").
 * Maps runs from the town's coordinates, where the searcher's position is what decides the list.
 */
export const SWEDEN = 2752;

export function toApiTask(job) {
  const where = job.kind === 'maps'
    ? { location_coordinate: `${job.lat},${job.lng},14z` }   // lat,lng,zoom
    : { location_code: SWEDEN };
  return {
    keyword: job.keyword,
    ...where,
    language_code: 'sv',
    device: job.device || 'desktop',
    depth: job.depth,
    tag: job.tag,
  };
}

function endpointFor(kind) {
  return kind === 'maps' ? '/serp/google/maps' : '/serp/google/organic';
}

/**
 * Live mode: one request per job, results straight back. Returns { result, cost, error }.
 * Retries twice (DataForSEO sometimes answers 40101 "Internal SE Server Error"); after that the job is
 * returned with result null and an error message instead of failing the whole run.
 */
export async function runLive(job, { tries = 3 } = {}) {
  let lastError = null;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const json = await call('POST', `${endpointFor(job.kind)}/live/advanced`, [toApiTask(job)]);
      const task = json.tasks[0];
      if (task.status_code === 20000) return { result: task.result?.[0] ?? null, cost: task.cost ?? 0, error: null };
      lastError = `${task.status_code} ${task.status_message}`;
    } catch (err) {
      lastError = err.message;
    }
    if (attempt < tries) await new Promise(r => setTimeout(r, 3000 * attempt));
  }
  return { result: null, cost: 0, error: lastError };
}

/** Standard queue: post up to 100 tasks per call. Returns [{ id, tag, cost }]. */
export async function postTasks(kind, jobs) {
  const out = [];
  for (let i = 0; i < jobs.length; i += 100) {
    const chunk = jobs.slice(i, i + 100);
    const json = await call('POST', `${endpointFor(kind)}/task_post`, chunk.map(toApiTask));
    for (const t of json.tasks) {
      if (t.status_code !== 20100) throw new Error(`task_post ${t.data?.tag}: ${t.status_code} ${t.status_message}`);
      out.push({ id: t.id, tag: t.data.tag, cost: t.cost ?? 0 });
    }
  }
  return out;
}

/** Standard queue: fetch one task (free). Returns the result, or null while it is still queued. */
export async function getTask(kind, id) {
  const json = await call('GET', `${endpointFor(kind)}/task_get/advanced/${id}`);
  const task = json.tasks[0];
  if (task.status_code === 20000) return task.result?.[0] ?? { items: [] };
  if ([40601, 40602].includes(task.status_code)) return null; // handed / in queue
  throw new Error(`task_get ${id}: ${task.status_code} ${task.status_message}`);
}
