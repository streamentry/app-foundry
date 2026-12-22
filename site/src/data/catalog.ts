import raw from './catalog.json';
import facts from './store-facts.json';
import play from './play-state.json';

export interface CatalogApp {
  id: string;
  name: string;
  title: string;
  tagline: string;
  descriptionShort: string;
  description: string;
  keywords: string | string[];
  category: string;
  descriptor: string;
  ascAppId: string | null;
  bundleId: string;
  /** Public on the App Store or on Google Play. Use appStoreUrl and playUrl for one store. */
  live: boolean;
  color: string;
}

/** Public App Store facts for apps on sale, refreshed by site/scripts/fetch-store-facts.mjs. */
export interface StoreFacts {
  storeUrl: string;
  version: string;
  released: string;
  updated: string;
  sizeBytes: number;
  minimumOs: string;
  iPad: boolean;
  languages: string[];
  /** ISO 639-1 codes of the App Store localizations, for schema.org inLanguage. */
  languageCodes: string[];
  price: number;
  ratingCount: number;
  contentRating: string;
  seller: string;
  developerUrl: string;
  shots: { src: string; width: number; height: number }[];
}

const storeFacts = facts as Record<string, StoreFacts>;

/** Public Google Play pages by app ID, refreshed by site/scripts/fetch-play-state.mjs. */
const playUrls = play.live as Record<string, string>;
/** The App Store lookup is fresher than the catalog's own flag, so either one counts. */
const onAppStore = new Set(
  (raw as CatalogApp[]).filter((a) => a.live || a.id in storeFacts).map((a) => a.id),
);

export const catalog: CatalogApp[] = (raw as CatalogApp[]).map((a) => ({
  ...a,
  live: onAppStore.has(a.id) || a.id in playUrls,
}));
export const appById = (id: string): CatalogApp | undefined => catalog.find((a) => a.id === id);
export const factsFor = (a: CatalogApp): StoreFacts | null => storeFacts[a.id] ?? null;
/** The App Store page, only for apps that are live there. */
export const appStoreUrl = (a: CatalogApp): string | null =>
  factsFor(a)?.storeUrl ??
  (onAppStore.has(a.id) && a.ascAppId ? `https://apps.apple.com/app/id${a.ascAppId}` : null);
/** The Google Play page, only for apps that are public there. */
export const playUrl = (a: CatalogApp): string | null => playUrls[a.id] ?? null;
export const iosApps = (): CatalogApp[] => catalog.filter((a) => appStoreUrl(a) !== null);
export const androidApps = (): CatalogApp[] => catalog.filter((a) => playUrl(a) !== null);
/** One sentence that says where an app can be downloaded today. */
export const availability = (a: CatalogApp): string => {
  const ios = appStoreUrl(a) !== null;
  const android = playUrl(a) !== null;
  if (ios && android)
    return `${a.name} is on the App Store for iPhone and on Google Play for Android.`;
  if (ios)
    return `${a.name} is on the App Store for iPhone. The Android version is not on Google Play yet.`;
  if (android)
    return `${a.name} is on Google Play for Android. The iPhone version is not on the App Store yet.`;
  return `${a.name} is not available to download yet. It is planned for iPhone and Android.`;
};
export const liveApps = (): CatalogApp[] => catalog.filter((a) => a.live);
export const comingApps = (): CatalogApp[] => catalog.filter((a) => !a.live);
/** The App Store developer page and seller name, taken from any live app. */
export const developer = (): { seller: string; url: string } | null => {
  const any = Object.values(storeFacts)[0];
  return any ? { seller: any.seller, url: any.developerUrl } : null;
};
export const keywordList = (a: CatalogApp): string[] =>
  (Array.isArray(a.keywords) ? a.keywords : a.keywords.split(','))
    .map((k) => k.trim())
    .filter(Boolean);

const SCHEMA_CATEGORY: Record<string, string> = {
  Productivity: 'BusinessApplication',
  Lifestyle: 'LifestyleApplication',
  Utilities: 'UtilitiesApplication',
  Business: 'BusinessApplication',
  Travel: 'TravelApplication',
  Education: 'EducationalApplication',
  Finance: 'FinanceApplication',
  'Health & Fitness': 'HealthApplication',
  Sports: 'SportsApplication',
  Games: 'GameApplication',
  Entertainment: 'EntertainmentApplication',
};
export const schemaCategory = (a: CatalogApp): string =>
  SCHEMA_CATEGORY[a.category] ?? 'UtilitiesApplication';

/** "41 MB" style size for people. */
export const formatSize = (bytes: number): string => `${Math.round(bytes / 1_000_000)} MB`;
/** "December 13, 2026" for an ISO date. */
export const formatDate = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
