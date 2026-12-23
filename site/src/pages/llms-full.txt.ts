import type { APIRoute } from 'astro';
import {
  appStoreUrl,
  catalog,
  factsFor,
  formatDate,
  formatSize,
  playUrl,
  type CatalogApp,
} from '../data/catalog';
import { contentFor } from '../data/content';
import { collectionOf } from '../data/collections';
import { absolute, siteName, tagline } from '../data/site';

export const prerender = true;

const section = (a: CatalogApp): string => {
  const c = contentFor(a.id);
  const facts = factsFor(a);
  const collection = collectionOf(a.id);
  const meta = [
    `URL: ${absolute(`/${a.id}/`)}`,
    `For: ${collection?.name ?? a.category}`,
    `Category: ${a.category}`,
    `Price: ${c.facts.price}`,
    `App Store (iPhone): ${appStoreUrl(a) ?? 'not yet'}`,
    `Google Play (Android): ${playUrl(a) ?? 'not yet'}`,
    ...(facts
      ? [
          `Requires: iOS ${facts.minimumOs} or later${facts.iPad ? ', iPhone and iPad' : ''}`,
          `Version on the App Store: ${facts.version}, updated ${formatDate(facts.updated)}`,
          `Size: ${formatSize(facts.sizeBytes)}`,
          `Languages: ${facts.languages.join(', ')}`,
        ]
      : []),
    ...(c.facts.export ? [`Export: ${c.facts.export}`] : []),
    ...(c.facts.reminders ? [`Reminders: ${c.facts.reminders}`] : []),
    'Works offline: yes. Account: none. Ads and third-party tracking: none. Anonymous first-party usage statistics: on by default, off in Settings.',
    `Privacy: ${absolute(`/${a.id}/privacy/`)}`,
    `Support: ${absolute(`/${a.id}/support/`)}`,
  ];
  return [
    `## ${a.name}: ${c.primaryQuery}`,
    '',
    c.answer,
    '',
    meta.join('\n'),
    '',
    'Good fit for:',
    ...c.bestFor.map((b) => `- ${b}`),
    '',
    'Not the best fit for:',
    ...c.notFor.map((n) => `- ${n}`),
    '',
    'How it works:',
    ...c.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`),
    '',
    'Questions:',
    ...c.faq.flatMap((f) => [`Q: ${f.q}`, `A: ${f.a}`]),
    '',
    'Store description:',
    '',
    a.description,
    '',
  ].join('\n');
};

export const GET: APIRoute = () => {
  const text = `# ${siteName}: full text\n\n> ${tagline}\n\nSource: ${absolute('/')}\n\n${catalog.map(section).join('\n')}`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
