import type { APIRoute } from 'astro';
import { absolute } from '../data/site';

export const prerender = true;

/** Every prerendered page, discovered from the file tree so new apps appear automatically. */
export const GET: APIRoute = () => {
  const files = Object.keys(import.meta.glob('./**/*.astro'));
  const paths = files
    .map((f) => f.replace(/^\.\//, '').replace(/\.astro$/, '').replace(/(^|\/)index$/, ''))
    .filter((p) => p !== '404')
    .map((p) => (p ? `/${p}/` : '/'))
    .sort();
  const urls = paths.map((p) => `  <url><loc>${absolute(p)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
