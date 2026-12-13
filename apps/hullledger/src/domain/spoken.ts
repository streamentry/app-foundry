/**
 * Screen-reader wording. Visible text keeps ISO dates and the short unit "h"; these helpers
 * rewrite them only for accessibility labels so VoiceOver and TalkBack read them as words.
 */

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_IN_TEXT = /\b\d{4}-\d{2}-\d{2}\b/g;
const HOURS_IN_TEXT = /(\d[\d,]*(?:\.\d)?) h\b/g;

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

/** Rewrites every ISO date and every "<figure> h" hour unit inside a sentence for speech. */
export function spokenText(text: string): string {
  return text
    .replace(ISO_DATE_IN_TEXT, (date) => spokenDate(date))
    .replace(HOURS_IN_TEXT, '$1 engine hours');
}
