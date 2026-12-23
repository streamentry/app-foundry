// Schema.org JSON-LD builders. Every node uses a stable @id so pages, apps and the organization link into one graph
// that search and answer engines can merge across the site.
import {
  absolute,
  parentName,
  parentUrl,
  siteName,
  siteOrigin,
  supportEmail,
  tagline,
} from '../data/site';
import {
  appStoreUrl,
  factsFor,
  keywordList,
  playUrl,
  schemaCategory,
  type CatalogApp,
  developer,
} from '../data/catalog';
import type { AppContent, FaqItem } from '../data/content';

export type JsonLd = Record<string, unknown>;
export interface Crumb {
  name: string;
  url: string;
}

export const ORG_ID = `${siteOrigin}/#organization`;
export const WEBSITE_ID = `${absolute('/')}#website`;
export const appNodeId = (a: CatalogApp): string => `${absolute(`/${a.id}/`)}#app`;

export const organization = (): JsonLd => {
  const dev = developer();
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: parentName,
    url: parentUrl,
    logo: {
      '@type': 'ImageObject',
      url: absolute('/apple-touch-icon.png'),
      width: 180,
      height: 180,
    },
    brand: { '@type': 'Brand', name: siteName, url: absolute('/'), slogan: tagline },
    ...(supportEmail
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            email: supportEmail,
            availableLanguage: 'en',
          },
        }
      : {}),
    ...(dev ? { sameAs: [dev.url] } : {}),
  };
};

export const website = (): JsonLd => ({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: siteName,
  url: absolute('/'),
  description: tagline,
  inLanguage: 'en',
  publisher: { '@id': ORG_ID },
});

export const breadcrumb = (crumbs: Crumb[]): JsonLd => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: c.name,
    item: c.url,
  })),
});

export const faqPage = (pageUrl: string, items: FaqItem[]): JsonLd => ({
  '@type': 'FAQPage',
  '@id': `${pageUrl}#faq`,
  isPartOf: { '@id': `${pageUrl}#webpage` },
  mainEntity: items.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});

/** A full MobileApplication node built only from catalog data, the app's own content and public store data. */
export const mobileApplication = (
  a: CatalogApp,
  content: AppContent,
  features: string[],
): JsonLd => {
  const url = absolute(`/${a.id}/`);
  const facts = factsFor(a);
  const android = playUrl(a);
  const stores = [appStoreUrl(a), android].filter((s): s is string => s !== null);
  const systems = [
    ...(facts || !android ? [facts ? `iOS ${facts.minimumOs} or later` : 'iOS'] : []),
    ...(android ? ['Android'] : []),
  ];
  return {
    '@type': 'MobileApplication',
    '@id': appNodeId(a),
    name: a.name,
    alternateName: a.title,
    description: content.answer,
    disambiguatingDescription: a.tagline,
    url,
    mainEntityOfPage: { '@id': `${url}#webpage` },
    image: absolute(`/icons/${a.id}.png`),
    applicationCategory: schemaCategory(a),
    applicationSubCategory: a.category,
    operatingSystem: systems.join(', '),
    ...(facts ? { availableOnDevice: facts.iPad ? 'iPhone, iPad' : 'iPhone' } : {}),
    isAccessibleForFree: true,
    publisher: { '@id': ORG_ID },
    author: { '@id': ORG_ID },
    keywords: [content.primaryQuery, ...keywordList(a)].join(', '),
    ...(features.length ? { featureList: features } : {}),
    ...(facts
      ? {
          softwareVersion: facts.version,
          datePublished: facts.released,
          dateModified: facts.updated,
          fileSize: `${Math.round(facts.sizeBytes / 1_000_000)}MB`,
          inLanguage: facts.languageCodes,
          screenshot: facts.shots.map((s) => ({
            '@type': 'ImageObject',
            url: absolute(s.src),
            width: s.width,
            height: s.height,
          })),
        }
      : {}),
    // Only apps on sale get an Offer: an app that is not out yet has nothing to buy or pre-order.
    ...(stores.length
      ? {
          offers: stores.map((url) => ({
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
            url,
          })),
          installUrl: stores[0],
          downloadUrl: stores[0],
          sameAs: stores,
        }
      : {}),
  };
};

/** A compact app reference for ItemLists on hub and collection pages. */
export const appListItem = (a: CatalogApp, position: number): JsonLd => ({
  '@type': 'ListItem',
  position,
  url: absolute(`/${a.id}/`),
  name: a.name,
});

export const itemList = (id: string, name: string, apps: CatalogApp[]): JsonLd => ({
  '@type': 'ItemList',
  '@id': id,
  name,
  numberOfItems: apps.length,
  itemListElement: apps.map((a, i) => appListItem(a, i + 1)),
});
