import raw from './catalog.json';

export interface CatalogApp {
  id: string; name: string; title: string; tagline: string; descriptionShort: string; description: string; keywords: string;
  category: string; descriptor: string; ascAppId: string | null; bundleId: string; live: boolean; color: string;
}

export const catalog = raw as CatalogApp[];
export const appById = (id: string): CatalogApp | undefined => catalog.find((a) => a.id === id);
/** The App Store page, only for apps that are live there. */
export const appStoreUrl = (a: CatalogApp): string | null => (a.live && a.ascAppId ? `https://apps.apple.com/app/id${a.ascAppId}` : null);
export const liveApps = (): CatalogApp[] => catalog.filter((a) => a.live);
export const comingApps = (): CatalogApp[] => catalog.filter((a) => !a.live);

const SCHEMA_CATEGORY: Record<string, string> = {
  Productivity: 'BusinessApplication', Lifestyle: 'LifestyleApplication', Utilities: 'UtilitiesApplication', Business: 'BusinessApplication',
  Travel: 'TravelApplication', Education: 'EducationalApplication', Finance: 'FinanceApplication', 'Health & Fitness': 'HealthApplication',
  Sports: 'SportsApplication', Games: 'GameApplication', Entertainment: 'EntertainmentApplication',
};
export const schemaCategory = (a: CatalogApp): string => SCHEMA_CATEGORY[a.category] ?? 'UtilitiesApplication';
