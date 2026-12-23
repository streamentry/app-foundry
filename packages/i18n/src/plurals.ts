/**
 * CLDR cardinal plural rules for whole numbers. Hermes (React Native) ships no Intl.PluralRules, so the rules are
 * written out here and checked against Node's Intl.PluralRules in `tests/core.test.mjs`. The "many" form some
 * languages use only for millions (es, fr, it, pt, ca) is folded into "other": no app string counts that high.
 */
export const PLURAL_CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;
export type PluralCategory = (typeof PLURAL_CATEGORIES)[number];

type Rule = (n: number) => PluralCategory;

const between = (n: number, low: number, high: number): boolean => n >= low && n <= high;

const never: Rule = () => 'other';
const single: Rule = (n) => (n === 1 ? 'one' : 'other');
const zeroOrOne: Rule = (n) => (n === 0 || n === 1 ? 'one' : 'other');
const eastSlavic: Rule = (n) => {
  const [d, h] = [n % 10, n % 100];
  if (d === 1 && h !== 11) return 'one';
  return between(d, 2, 4) && !between(h, 12, 14) ? 'few' : 'many';
};
const southSlavic: Rule = (n) => {
  const [d, h] = [n % 10, n % 100];
  if (d === 1 && h !== 11) return 'one';
  return between(d, 2, 4) && !between(h, 12, 14) ? 'few' : 'other';
};
const polish: Rule = (n) => {
  if (n === 1) return 'one';
  return between(n % 10, 2, 4) && !between(n % 100, 12, 14) ? 'few' : 'many';
};
const czechoslovak: Rule = (n) => (n === 1 ? 'one' : between(n, 2, 4) ? 'few' : 'other');
const slovenian: Rule = (n) => {
  const h = n % 100;
  return h === 1 ? 'one' : h === 2 ? 'two' : h === 3 || h === 4 ? 'few' : 'other';
};
const lithuanian: Rule = (n) => {
  const [d, h] = [n % 10, n % 100];
  if (between(h, 11, 19) || d === 0) return 'other';
  return d === 1 ? 'one' : 'few';
};
const latvian: Rule = (n) => {
  const [d, h] = [n % 10, n % 100];
  if (d === 0 || between(h, 11, 19)) return 'zero';
  return d === 1 ? 'one' : 'other';
};
const romanian: Rule = (n) =>
  n === 1 ? 'one' : n === 0 || between(n % 100, 1, 19) ? 'few' : 'other';
const arabic: Rule = (n) => {
  if (n === 0) return 'zero';
  if (n === 1) return 'one';
  if (n === 2) return 'two';
  const h = n % 100;
  return between(h, 3, 10) ? 'few' : between(h, 11, 99) ? 'many' : 'other';
};
const hebrew: Rule = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : 'other');
const filipino: Rule = (n) => ([4, 6, 9].includes(n % 10) ? 'other' : 'one');
const endsInOne: Rule = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'one' : 'other');

const RULES: Readonly<Record<string, Rule>> = {
  ja: never,
  ko: never,
  zh: never,
  vi: never,
  th: never,
  id: never,
  ms: never,
  lo: never,
  km: never,
  my: never,
  fr: zeroOrOne,
  pt: zeroOrOne,
  hy: zeroOrOne,
  hi: zeroOrOne,
  bn: zeroOrOne,
  gu: zeroOrOne,
  kn: zeroOrOne,
  fa: zeroOrOne,
  am: zeroOrOne,
  pa: zeroOrOne,
  si: zeroOrOne,
  'pt-PT': single,
  ru: eastSlavic,
  uk: eastSlavic,
  sr: southSlavic,
  hr: southSlavic,
  pl: polish,
  cs: czechoslovak,
  sk: czechoslovak,
  sl: slovenian,
  lt: lithuanian,
  lv: latvian,
  ro: romanian,
  ar: arabic,
  he: hebrew,
  fil: filipino,
  is: endsInOne,
  mk: endsInOne,
};

const ruleFor = (language: string): Rule =>
  RULES[language] ?? RULES[language.split('-')[0] ?? ''] ?? single;

/** The plural form a language uses for a count. Fractions use "other". */
export function pluralCategory(language: string, count: number): PluralCategory {
  const n = Math.abs(count);
  return Number.isInteger(n) ? ruleFor(language)(n) : 'other';
}

/** Every form a language needs for whole numbers, always including "other". */
export function pluralCategories(language: string): PluralCategory[] {
  const used = new Set<PluralCategory>(['other']);
  for (let n = 0; n <= 200; n += 1) used.add(ruleFor(language)(n));
  return PLURAL_CATEGORIES.filter((c) => used.has(c));
}
