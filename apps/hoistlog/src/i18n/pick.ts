/** The app's languages, as BCP 47 tags. Keep in step with `locales/` and the iOS CFBundleLocalizations in app.json. */
export const LOCALES = [
  'en', 'ar', 'ca', 'cs', 'da', 'de', 'el', 'es', 'fi', 'fr', 'he', 'hi', 'hr', 'hu', 'id', 'it', 'ja', 'ko', 'ms',
  'nb', 'nl', 'pl', 'pt-BR', 'pt-PT', 'ro', 'ru', 'sk', 'sv', 'th', 'tr', 'uk', 'vi', 'zh-Hans', 'zh-Hant',
] as const;
export type LocaleId = (typeof LOCALES)[number];

/** Languages written right to left. Numbers, dates and the reading field stay left to right in these too. */
export const RTL_LOCALES: ReadonlySet<LocaleId> = new Set<LocaleId>(['ar', 'he']);

const ALIASES: Readonly<Record<string, LocaleId>> = { iw: 'he', in: 'id', no: 'nb', nn: 'nb', pt: 'pt-BR' };
const TRADITIONAL_REGIONS = new Set(['TW', 'HK', 'MO']);

/** Maps one tag ("de-AT", "zh-Hant-TW", "pt_PT") to a supported language, or null. */
export function matchLocale(tag: string): LocaleId | null {
  const parts = tag.trim().replace(/_/g, '-').split('-').filter(Boolean);
  const lang = parts[0]?.toLowerCase();
  if (!lang) return null;
  const rest = parts.slice(1);
  if (lang === 'zh') {
    const script = rest.find((p) => p.length === 4)?.toLowerCase();
    if (script === 'hant') return 'zh-Hant';
    if (script === 'hans') return 'zh-Hans';
    return rest.some((p) => TRADITIONAL_REGIONS.has(p.toUpperCase())) ? 'zh-Hant' : 'zh-Hans';
  }
  if (lang === 'pt') return rest.some((p) => p.toUpperCase() !== 'BR' && p.length === 2) ? 'pt-PT' : 'pt-BR';
  const aliased = ALIASES[lang];
  if (aliased) return aliased;
  return (LOCALES as readonly string[]).includes(lang) ? (lang as LocaleId) : null;
}

/** The first supported language in the user's preference order; English when none matches. */
export function pickLocale(tags: readonly string[]): LocaleId {
  for (const tag of tags) {
    const hit = matchLocale(tag);
    if (hit) return hit;
  }
  return 'en';
}
