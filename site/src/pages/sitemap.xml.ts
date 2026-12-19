import type { APIRoute } from 'astro';
import { absolute } from '../data/site';
import { appById, factsFor } from '../data/catalog';
import { collections } from '../data/collections';
import { lastModified } from '../lib/lastmod';

export const prerender = true;

interface Entry {
  path: string;
  lastmod?: string;
  images: { loc: string; title: string }[];
}

const xml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Every prerendered page, discovered from the file tree so new apps appear automatically, plus collection pages. */
export const GET: APIRoute = () => {
  const files = Object.keys(import.meta.glob('./**/*.astro')).filter((f) => !f.includes('['));
  const entries: Entry[] = files
    .map((f) => {
      const route = f
        .replace(/^\.\//, '')
        .replace(/\.astro$/, '')
        .replace(/(^|\/)index$/, '');
      return { route, file: `src/pages/${f.replace(/^\.\//, '')}` };
    })
    .filter(({ route }) => route !== '404')
    .map(({ route, file }) => {
      const path = route ? `/${route}/` : '/';
      const [id, sub] = route.split('/');
      const app = id ? appById(id) : undefined;
      if (app && !sub) {
        const facts = factsFor(app);
        return {
          path,
          lastmod: lastModified([file, `src/content/apps/${app.id}.json`], [facts?.updated]),
          images: [
            { loc: absolute(`/icons/${app.id}.png`), title: `${app.name} app icon` },
            ...(facts?.shots ?? []).map((s, i) => ({
              loc: absolute(s.src),
              title: `${app.name} screenshot ${i + 1}`,
            })),
          ],
        };
      }
      return { path, lastmod: lastModified([file]), images: [] };
    });
  const collectionEntries: Entry[] = collections.map((c) => ({
    path: `/for/${c.slug}/`,
    lastmod: lastModified([
      'src/pages/for/[slug].astro',
      'src/data/collections.ts',
      ...c.apps.map((id) => `src/content/apps/${id}.json`),
    ]),
    images: [],
  }));
  const urls = [...entries, ...collectionEntries]
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((e) => {
      const images = e.images
        .map((i) => `\n    <image:image><image:loc>${xml(i.loc)}</image:loc></image:image>`)
        .join('');
      const lastmod = e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : '';
      return `  <url>\n    <loc>${xml(absolute(e.path))}</loc>${lastmod}${images}\n  </url>`;
    })
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
