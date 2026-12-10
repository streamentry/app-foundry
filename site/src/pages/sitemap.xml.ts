import { siteOrigin } from '../data/site';

export const prerender = true;

export function GET() {
  // Initial reviewed source pages only; add others after checking canonical URLs.
  const paths = ['/', '/apps/shift-calendar/', '/acrefolio/'];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map((path) => '<url><loc>' + new URL(path, siteOrigin).href + '</loc></url>').join('') +
    '</urlset>';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
