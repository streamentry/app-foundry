import raw from './catalog.json';
import facts from './store-facts.json';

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

/** An app counts as live when the public App Store lookup returned it, which is fresher than the catalog's own flag. */
export const catalog: CatalogApp[] = (raw as CatalogApp[]).map((a) => ({
  ...a,
  live: a.live || a.id in storeFacts,
}));
export const appById = (id: string): CatalogApp | undefined => catalog.find((a) => a.id === id);
export const factsFor = (a: CatalogApp): StoreFacts | null => storeFacts[a.id] ?? null;
/** The App Store page, only for apps that are live there. */
export const appStoreUrl = (a: CatalogApp): string | null =>
  factsFor(a)?.storeUrl ??
  (a.live && a.ascAppId ? `https://apps.apple.com/app/id${a.ascAppId}` : null);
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
