import type { APIRoute } from 'astro';
import { appStoreUrl, catalog } from '../data/catalog';
import { absolute, siteName, tagline } from '../data/site';

export const prerender = true;

export const GET: APIRoute = () => {
  const apps = catalog
    .map((a) => `## ${a.title}\n\nURL: ${absolute(`/${a.id}/`)}\nCategory: ${a.category}\nPrice: Free to download${appStoreUrl(a) ? `\nApp Store: ${appStoreUrl(a)}` : '\nStatus: not yet on the App Store'}\nPrivacy: ${absolute(`/${a.id}/privacy/`)}\nSupport: ${absolute(`/${a.id}/support/`)}\n\n${a.description}\n`)
    .join('\n');
  const text = `# ${siteName}: full text\n\n> ${tagline}\n\nSource: ${absolute('/')}\n\n${apps}`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
