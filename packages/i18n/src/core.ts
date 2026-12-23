/**
 * Pure translation core shared by Foundry apps. No React or device imports, so it is unit-tested headlessly.
 *
 * Each app keeps an English dictionary (`as const`) and one dictionary per language with the same keys. Plural
 * strings use the keys `<key>.one` / `<key>.other`, plus `.zero`, `.two`, `.few` and `.many` where a language needs
 * them. `{name}` placeholders are filled from the values passed to `t`. `checkTranslation` is the contract every
 * app's locale test runs for each language.
 */
import { PLURAL_CATEGORIES, pluralCategories, pluralCategory } from './plurals.ts';

export {
  PLURAL_CATEGORIES,
  pluralCategories,
  pluralCategory,
  type PluralCategory,
} from './plurals.ts';

export type Dictionary = Readonly<Record<string, string>>;
export type Vars = Readonly<Record<string, string | number>>;

/** Languages written right to left. */
const RTL = new Set(['ar', 'fa', 'he', 'ur']);
export const isRightToLeft = (language: string): boolean => RTL.has(language.split('-')[0] ?? '');

/** Codes that systems report for a language an app lists under another code. */
const ALIASES: Readonly<Record<string, string>> = {
  iw: 'he',
  in: 'id',
  no: 'nb',
  nn: 'nb',
  tl: 'fil',
  sh: 'sr',
  bs: 'hr',
};
const TRADITIONAL = /-(hant|tw|hk|mo)\b/;

function match(raw: string, supported: readonly string[]): string | undefined {
  const lower = raw.trim().replace(/_/g, '-').toLowerCase();
  const code = lower.split('-')[0] ?? '';
  const base = ALIASES[code] ?? code;
  const has = (tag: string): string | undefined => supported.find((s) => s.toLowerCase() === tag);
  if (base === 'zh') return has(TRADITIONAL.test(lower) ? 'zh-hant' : 'zh-hans');
  // Brazil's Portuguese is the default; Portugal and the African and Asian regions follow the European form.
  if (base === 'pt')
    return has(/^pt(-latn)?(-br)?$/.test(lower) ? 'pt-br' : 'pt-pt') ?? has('pt-br') ?? has('pt');
  return has(lower) ?? has(base);
}

/** The first supported language in the device's preference order (BCP 47 tags, best first); the first supported one otherwise. */
export function pickLanguage(preferred: readonly string[], supported: readonly string[]): string {
  for (const tag of preferred) {
    const hit = match(tag, supported);
    if (hit) return hit;
  }
  return supported[0] ?? 'en';
}

/** Replaces `{name}` with vars.name. Unknown placeholders are left visible so they are caught in review. */
export function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = vars[name];
    return value === undefined ? whole : String(value);
  });
}

export interface Translator<K extends string> {
  readonly language: string;
  t(key: K, vars?: Vars): string;
  /** Plural: picks `<key>.<category>` for `count`, falling back to `<key>.other`. */
  tn(key: string, count: number, vars?: Vars): string;
}

/** Builds `t` and `tn` for one language. Missing keys fall back to English, so a gap never shows a raw key. */
export function createTranslator<T extends Dictionary>(
  en: T,
  dictionary: Dictionary | null,
  language: string,
): Translator<Extract<keyof T, string>> {
  const dict: Dictionary = dictionary ?? en;
  const active = dictionary ? language : 'en';
  return {
    language: active,
    t: (key, vars) => interpolate(dict[key] ?? en[key] ?? key, vars),
    tn: (key, count, vars) => {
      const own = dict[`${key}.${pluralCategory(active, count)}`] ?? dict[`${key}.other`];
      const template =
        own ?? en[`${key}.${pluralCategory('en', count)}`] ?? en[`${key}.other`] ?? key;
      return interpolate(template, { count, ...vars });
    },
  };
}

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();

const FORM = new RegExp(`\\.(${PLURAL_CATEGORIES.join('|')})$`);

/** The base of a plural key ("count.unit.one" gives "count.unit"), or null for an ordinary key. */
export function pluralBase(key: string, en: Dictionary): string | null {
  const base = key.replace(FORM, '');
  return base !== key && `${base}.other` in en && `${base}.one` in en ? base : null;
}

/** Arabic and Hebrew name exact counts of 0, 1 and 2 in the noun itself, so the number may be left out there. */
const mayOmitCount = (language: string, form: string): boolean =>
  (language === 'ar' && ['zero', 'one', 'two'].includes(form)) ||
  (language === 'he' && ['one', 'two'].includes(form));

/** Every key a language must define: the ordinary English keys, plus each plural group in the forms it uses. */
export function requiredKeys(en: Dictionary, language: string): string[] {
  const forms = pluralCategories(language);
  const keys = new Set<string>();
  for (const key of Object.keys(en)) {
    const base = pluralBase(key, en);
    if (base) forms.forEach((f) => keys.add(`${base}.${f}`));
    else keys.add(key);
  }
  return [...keys];
}

/** Lists problems in one translation against English: missing or extra keys, empty or padded values, and placeholder mismatches. */
export function checkTranslation(en: Dictionary, other: Dictionary, language: string): string[] {
  const problems: string[] = [];
  const required = new Set(requiredKeys(en, language));
  for (const key of Object.keys(other))
    if (!required.has(key)) problems.push(`${language}: extra key ${key}`);
  for (const key of required) {
    const value = other[key];
    if (value === undefined) {
      problems.push(`${language}: missing key ${key}`);
      continue;
    }
    if (!value.trim()) {
      problems.push(`${language}: empty value for ${key}`);
      continue;
    }
    const base = pluralBase(key, en) ?? (key in en ? null : key.replace(FORM, ''));
    const want = placeholders(en[base ? `${base}.other` : key] ?? '').join();
    const got = placeholders(value).join();
    const form = key.slice(key.lastIndexOf('.') + 1);
    const withoutCount = want
      .split(',')
      .filter((p) => p !== 'count')
      .join();
    if (got !== want && !(base && mayOmitCount(language, form) && got === withoutCount)) {
      problems.push(`${language}: placeholders in ${key} are {${got}} but English has {${want}}`);
    }
  }
  return problems;
}
