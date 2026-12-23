import { readdirSync, readFileSync } from 'node:fs';

const STORE = new URL('../../store/', import.meta.url);

/** Languages the app ships; every listing states this number. */
export const APP_LANGUAGES = 71;

/** Every App Store Connect locale (50 since 31 March 2026), from Apple's "locale shortcodes" table. */
export const APPLE_LOCALES = [
  'ar-SA', 'bn-BD', 'ca', 'cs', 'da', 'de-DE', 'el', 'en-AU', 'en-CA', 'en-GB', 'en-US', 'es-ES', 'es-MX', 'fi', 'fr-CA', 'fr-FR',
  'gu-IN', 'he', 'hi', 'hr', 'hu', 'id', 'it', 'ja', 'kn-IN', 'ko', 'ml-IN', 'mr-IN', 'ms', 'nl-NL', 'no', 'or-IN', 'pa-IN', 'pl',
  'pt-BR', 'pt-PT', 'ro', 'ru', 'sk', 'sl-SI', 'sv', 'ta-IN', 'te-IN', 'th', 'tr', 'uk', 'ur-PK', 'vi', 'zh-Hans', 'zh-Hant',
];

/** App languages that Google Play has a listing for and the App Store has not, by Play language code. */
export const PLAY_ONLY = [
  'af', 'am', 'az-AZ', 'bg', 'et', 'eu-ES', 'fa', 'fil', 'gl-ES', 'hy-AM', 'is-IS', 'ka-GE', 'kk', 'km-KH', 'lo-LA', 'lt', 'lv',
  'mk-MK', 'mn-MN', 'my-MM', 'ne-NP', 'si-LK', 'sq', 'sr', 'sw',
];

/** The longest each field may be, in the unit the stores count. Play's "What's new" is the shorter one, at 500. */
export const LIMITS = { title: 30, subtitle: 30, playShort: 80, promoText: 170, keywords: 100, description: 4000, releaseNotes: 500 };

/** Words that would claim a certification, an authority behind the app, or a paid tier it does not have. */
const CLAIMS = /HACCP|ISO ?22000|\bFDA\b|\bUSDA\b|sanepid|certif|ColdHold Pro\b|#1/i;

const LISTING_FOLDERS = { apple: 'listing', play: 'listing-play' };

export const localesIn = (store) =>
  readdirSync(new URL(`${LISTING_FOLDERS[store]}/`, STORE)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();

export const readListing = (store, locale) => JSON.parse(readFileSync(new URL(`${LISTING_FOLDERS[store]}/${locale}.json`, STORE), 'utf8'));

const textOf = (listing, field) => (field === 'keywords' ? (listing.keywords ?? []).join(',') : listing[field]);
const bullets = (text) => text.split('\n').filter((line) => line.startsWith('• ')).length;
const isEnglish = (locale) => locale.startsWith('en-');

/** Everything wrong with one listing, as sentences; empty when it is good. */
export function listingProblems(locale, listing, english) {
  const problems = [];
  const fields = Object.keys(LIMITS);
  if (Object.keys(listing).sort().join() !== [...fields].sort().join()) problems.push(`fields are ${Object.keys(listing).join(', ')}`);
  for (const field of fields) {
    const text = textOf(listing, field);
    if (typeof text !== 'string' || !text.trim()) { problems.push(`${field} is missing`); continue; }
    if (text !== text.trim()) problems.push(`${field} starts or ends with a space`);
    if (text.length > LIMITS[field]) problems.push(`${field} has ${text.length} characters, over ${LIMITS[field]}`);
    if (CLAIMS.test(text)) problems.push(`${field} says "${text.match(CLAIMS)[0]}"`);
    if (!isEnglish(locale) && text === textOf(english, field)) problems.push(`${field} is still English`);
  }
  if (problems.length > 0) return problems;
  if (!listing.title.includes('ColdHold') || listing.title === 'ColdHold') problems.push('title needs ColdHold and what it is');
  for (const field of ['description', 'releaseNotes']) {
    if (bullets(listing[field]) !== bullets(english[field])) problems.push(`${field} has ${bullets(listing[field])} bullets, not ${bullets(english[field])}`);
    if (!listing[field].includes(String(APP_LANGUAGES))) problems.push(`${field} does not say ${APP_LANGUAGES} languages`);
  }
  if (listing.description.split('\n\n').length !== english.description.split('\n\n').length) problems.push('description has another number of paragraphs');
  for (const word of ['PDF', 'CSV']) if (!listing.description.includes(word)) problems.push(`description does not mention ${word}`);
  const words = listing.keywords.map((k) => k.trim().toLowerCase());
  if (new Set(words).size !== words.length) problems.push('a keyword is there twice');
  if (words.some((w) => w.includes(','))) problems.push('a keyword contains a comma');
  const shown = `${listing.title} ${listing.subtitle}`.toLowerCase().split(/[\s:,.·•&،、]+/);
  const wasted = words.filter((w) => shown.includes(w));
  if (wasted.length > 0) problems.push(`keywords already in the name or subtitle: ${wasted.join(', ')}`);
  return problems;
}
