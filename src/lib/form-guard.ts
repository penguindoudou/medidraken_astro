import { env as workerEnv } from 'cloudflare:workers';
import { cleanPath, countLead, townFor } from './leads.ts';
import { FLAG_LABELS, flagReasons, rejectionReason, type Flag, type FormRules, type Rejection } from './form-spam-rules.ts';

export const TURNSTILE_SITE_KEY = '0x4AAAAAAGptpRIWNK8lwY2p';

// siteverify reports the page's hostname; localhost is only accepted in dev builds.
const EXPECTED_HOSTNAMES = new Set(
  import.meta.env.DEV ? ['localhost', '127.0.0.1'] : ['www.medidraken.com', 'medidraken.com'],
);

export type FormId = 'kontakt' | 'foretag';

export type GuardResult =
  | { outcome: 'honeypot' }
  | { outcome: 'rejected'; reason: Rejection | 'turnstile_failed' }
  | { outcome: 'accepted'; flags: Flag[] };

function setting(name: string): string | undefined {
  return workerEnv?.[name] || process.env[name] || undefined;
}

function telegramConfig() {
  let botToken = import.meta.env.TELEGRAM_BOT_TOKEN || setting('TELEGRAM_BOT_TOKEN');
  const chatId = import.meta.env.TELEGRAM_CHAT_ID || setting('TELEGRAM_CHAT_ID');
  const flaggedChatId = import.meta.env.TELEGRAM_FLAGGED_CHAT_ID || setting('TELEGRAM_FLAGGED_CHAT_ID');
  // Tolerates a token pasted with quotes or with the URL's 'bot' prefix.
  if (botToken) botToken = botToken.trim().replace(/^['"]|['"]$/g, '').replace(/^bot/i, '');
  return { botToken, chatId, flaggedChatId };
}

async function verifyTurnstile(token: string, action: FormId, ip: string | null): Promise<string[]> {
  const secret = setting('TURNSTILE_SECRET');
  if (!secret) return ['missing-secret'];
  if (token.length === 0 || token.length > 2048) return ['missing-token'];

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!response.ok) return [`http-${response.status}`];
    const result = (await response.json()) as { success: boolean; action?: string; hostname?: string; 'error-codes'?: string[] };
    if (!result.success) return result['error-codes']?.length ? result['error-codes'] : ['not-success'];
    if (result.action !== action) return ['wrong-action'];
    if (!EXPECTED_HOSTNAMES.has(result.hostname ?? '')) return ['wrong-hostname'];
    return [];
  } catch {
    return ['siteverify-unreachable'];
  }
}

// One log line per submission, for Workers Logs. No names, emails or message text.
function log(form: FormId, request: Request, fields: Record<string, unknown>) {
  const cf = (request as Request & { cf?: { country?: string; asOrganization?: string } }).cf;
  console.log(JSON.stringify({ event: 'contact_form', form, country: cf?.country, network: cf?.asOrganization, ...fields }));
}

export async function guardSubmission(form: FormId, data: FormData, request: Request, rules: FormRules): Promise<GuardResult> {
  const started = Number(data.get('form_started'));
  const fillSeconds = Number.isFinite(started) && started > 0 ? Math.round((Date.now() - started) / 1000) : null;

  // For lead counting: the page the visitor came from (hidden field set in the browser) and the chosen town(s).
  const page = cleanPath(data.get('lead_page'));
  const towns = data.getAll('location').map(String);
  const town = townFor(page, towns.length > 1 ? 'flera' : towns[0]);
  const host = new URL(request.url).host;

  if (data.get('website')) {
    countLead('form_blocked', page, town, form, host);
    log(form, request, { outcome: 'honeypot', fill_seconds: fillSeconds });
    return { outcome: 'honeypot' };
  }

  const reason = rejectionReason(data, rules, Date.now());
  if (reason) {
    countLead('form_blocked', page, town, form, host);
    log(form, request, { outcome: 'rejected', reason, fill_seconds: fillSeconds });
    return { outcome: 'rejected', reason };
  }

  const errors = await verifyTurnstile(String(data.get('cf-turnstile-response') ?? ''), form, request.headers.get('CF-Connecting-IP'));
  if (errors.length > 0) {
    countLead('form_blocked', page, town, form, host);
    log(form, request, { outcome: 'rejected', reason: 'turnstile_failed', turnstile_errors: errors, fill_seconds: fillSeconds });
    return { outcome: 'rejected', reason: 'turnstile_failed' };
  }

  const flags = flagReasons(data, rules);
  countLead(flags.length > 0 ? 'form_flagged' : 'form_sent', page, town, form, host);
  log(form, request, { outcome: flags.length > 0 ? 'flagged' : 'sent', flags, fill_seconds: fillSeconds });
  return { outcome: 'accepted', flags };
}

// Flagged messages go to the flagged chat; until that chat is set, they go to the main chat with a warning.
export async function sendToTelegram(text: string, flags: Flag[]): Promise<boolean> {
  const { botToken, chatId, flaggedChatId } = telegramConfig();
  if (!botToken || !chatId) {
    console.error('Missing telegram credentials');
    return false;
  }

  let message = text;
  if (flags.length > 0) {
    message = `⚠️ <b>Möjlig spam:</b> ${flags.map((flag) => FLAG_LABELS[flag]).join(', ')}\n\n${text}`;
  }
  if (message.length > 4000) message = truncateHtml(message, 4000) + '... [Klippt]';

  const send = async (target: string) => {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: target, text: message, parse_mode: 'HTML' }),
    });
    if (!response.ok) console.error('Telegram API Error:', await response.text());
    return response.ok;
  };

  if (flags.length > 0 && flaggedChatId && (await send(flaggedChatId))) return true;
  return send(chatId);
}

// Telegram rejects messages over 4096 characters, and rejects HTML cut inside a tag or entity.
function truncateHtml(html: string, max: number) {
  let cut = html.substring(0, max).replace(/<[^>]*$|&[^;\s]*$/, '');
  for (const tag of ['b', 'i']) {
    const open = cut.lastIndexOf(`<${tag}>`);
    if (open > cut.lastIndexOf(`</${tag}>`)) cut = cut.substring(0, open);
  }
  return cut;
}
