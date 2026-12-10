// Pure checks for the contact forms, kept free of runtime imports so they can be tested in Node.

export const MIN_FILL_MS = 3000;
const MAX_LINE_LENGTH = 300;
const MAX_TEXT_LENGTH = 10000;

export type FormRules = {
  required: string[];
  // Free-text fields: checked for links and for the same pitch pasted twice.
  textFields: string[];
  // Fields where a real name is expected.
  nameFields: string[];
  phoneField: string;
  // Checkbox groups where ticking every option is a bot pattern.
  checkboxGroups: { field: string; options: string[] }[];
  // At least one of these must be present (empty list: no such rule).
  requireOneOf: string[];
};

export type Rejection =
  | 'too_fast'
  | 'missing_timestamp'
  | 'missing_required'
  | 'invalid_email'
  | 'too_long'
  | 'no_choice';

const value = (data: FormData, field: string) => String(data.get(field) ?? '').trim();

export function rejectionReason(data: FormData, rules: FormRules, now: number): Rejection | null {
  const started = Number(data.get('form_started'));
  if (!Number.isFinite(started) || started <= 0) return 'missing_timestamp';
  if (now - started < MIN_FILL_MS) return 'too_fast';

  if (rules.required.some((field) => value(data, field) === '')) return 'missing_required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value(data, 'email'))) return 'invalid_email';

  for (const [field, raw] of data.entries()) {
    if (typeof raw !== 'string') continue;
    const limit = rules.textFields.includes(field) ? MAX_TEXT_LENGTH : MAX_LINE_LENGTH;
    if (field !== 'cf-turnstile-response' && raw.length > limit) return 'too_long';
  }

  if (rules.requireOneOf.length > 0 && !rules.requireOneOf.some((field) => value(data, field) !== '')) {
    return 'no_choice';
  }
  return null;
}

// Flag reasons, shown in Swedish at the top of the flagged Telegram message.
export const FLAG_LABELS = {
  link: 'Länk i texten',
  every_option: 'Alla alternativ ikryssade',
  odd_phone: 'Ovanligt telefonnummer',
  name_without_letters: 'Namn utan bokstäver',
  duplicate_text: 'Samma text i flera fält',
} as const;

export type Flag = keyof typeof FLAG_LABELS;

const LINK_RE = /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(?:com|net|org|io|co|biz|info|xyz|ru|top|online|site|app|ai)\b/i;

function words(text: string) {
  return new Set(text.toLowerCase().match(/\p{L}{3,}/gu) ?? []);
}

function similarity(a: string, b: string) {
  const wa = words(a);
  const wb = words(b);
  if (wa.size === 0 || wb.size === 0) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared / (wa.size + wb.size - shared);
}

export function flagReasons(data: FormData, rules: FormRules): Flag[] {
  const flags: Flag[] = [];
  const texts = rules.textFields.map((field) => value(data, field)).filter(Boolean);

  if ([...texts, ...rules.nameFields.map((field) => value(data, field))].some((t) => LINK_RE.test(t))) {
    flags.push('link');
  }

  const tickedEverything = rules.checkboxGroups.some(({ field, options }) => {
    const ticked = new Set(data.getAll(field).map(String));
    return options.every((option) => ticked.has(option));
  });
  if (tickedEverything) flags.push('every_option');

  const phone = value(data, rules.phoneField).replace(/[^\d+]/g, '');
  // Swedish numbers start with 0; foreign ones are usually written with + or 00.
  if (phone && (/(\d)\1{5,}/.test(phone) || !/^(\+|0)/.test(phone))) flags.push('odd_phone');

  if (rules.nameFields.some((field) => { const v = value(data, field); return v && !/\p{L}/u.test(v); })) {
    flags.push('name_without_letters');
  }

  const long = texts.filter((t) => t.length >= 150);
  const duplicated = long.some((a, i) => long.slice(i + 1).some((b) => similarity(a, b) >= 0.5));
  if (duplicated) flags.push('duplicate_text');

  return flags;
}
