/**
 * Screen-reader wording. Visible text keeps ISO dates and the short units (hrs, mi, km);
 * these helpers rewrite them only for accessibility labels so VoiceOver and TalkBack read them as words.
 */

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_IN_TEXT = /\b\d{4}-\d{2}-\d{2}\b/g;

/** Order matters: "gen hrs" and "eng hrs" must be rewritten before the generic "hrs" rule. */
const UNIT_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/ gen hrs\b/g, ' generator hours'],
  [/ eng hrs\b/g, ' engine hours'],
  [/(\d) hrs\b/g, '$1 hours'],
  [/(\d) mi\b/g, '$1 miles'],
  [/(\d) km\b/g, '$1 kilometres'],
];

/** '2027-12-04' → '4 December 2027'. Anything that is not a valid YYYY-MM-DD key is returned unchanged. */
export function spokenDate(key: string): string {
  const match = ISO_DATE.exec(key);
  if (!match) return key;
  const [, year, month, day] = match;
  const monthIndex = Number(month) - 1;
  const dayNumber = Number(day);
  if (monthIndex < 0 || monthIndex > 11 || dayNumber < 1 || dayNumber > 31) return key;
  return `${dayNumber} ${MONTH_NAMES[monthIndex]} ${year}`;
}

/** Rewrites every ISO date and every RigAtlas unit abbreviation (hrs, mi, km) inside a sentence for speech. */
export function spokenText(text: string): string {
  let out = text.replace(ISO_DATE_IN_TEXT, (date) => spokenDate(date));
  for (const [pattern, replacement] of UNIT_RULES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}
