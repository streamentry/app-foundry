// Post-build SEO and integrity checks for the built site in site/dist/client. Run after `npm run site:build`:
//   node site/scripts/check-site.mjs
// Fails (exit 1) on: missing or duplicate H1, title or description out of range, missing canonical, broken JSON-LD,
// broken internal links or images, images without alt/size, pages that do not link the sister game sites, and
// sitemap entries that do not match indexable pages.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://runlumi.app';
const BASE = '/apps';
/** Game catalogs on this origin that every page links, so people and crawlers can reach them from here. */
const GAME_SITES = [`${ORIGIN}/webgames`, `${ORIGIN}/games/`];
const root = fileURLToPath(new URL('../dist/client/', import.meta.url));
const catalog = JSON.parse(
  readFileSync(fileURLToPath(new URL('../src/data/catalog.json', import.meta.url)), 'utf8'),
);
const appIds = new Set(catalog.map((a) => a.id));
const readData = (name) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../src/data/${name}`, import.meta.url)), 'utf8'));
const appStoreFacts = readData('store-facts.json');
const playLive = readData('play-state.json').live;
if (!existsSync(join(root, 'apps'))) {
  console.error('No build found. Run npm run site:build first.');
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir).flatMap((f) =>
    statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)],
  );
const pages = walk(join(root, 'apps')).filter((f) => f.endsWith('.html'));
const problems = [];
const sourceHeaders = readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8');
if (!sourceHeaders.includes('https://www.googletagmanager.com') || !sourceHeaders.includes('https://www.google-analytics.com')) {
  problems.push('site CSP must allow Google Analytics script and requests');
}
const indexable = new Set();
const definedIds = new Set();
const idRefs = [];

/** Resolves a site path such as /apps/gridwell/ to a file in the build, or null. */
const resolvePath = (path) => {
  let clean;
  try {
    clean = decodeURIComponent(path.split('#')[0].split('?')[0]);
  } catch {
    return null;
  }
  if (!clean.startsWith(`${BASE}/`) && clean !== BASE) return 'external';
  const file = join(root, clean);
  if (clean.endsWith('/'))
    return existsSync(join(file, 'index.html')) ? join(file, 'index.html') : null;
  return existsSync(file) ? file : null;
};

for (const file of pages) {
  const rel = '/' + relative(root, file);
  const html = readFileSync(file, 'utf8');
  const p = (msg) => problems.push(`${rel}: ${msg}`);
  const is404 = rel.endsWith('/404.html');
  if (!html.includes('landing-analytics.js')) p('missing sitewide Google Analytics tag');
  if (!/<main[\s\S]*class="analytics-disclosure"[\s\S]*<\/main>/.test(html)) p('missing analytics disclosure inside main');
  for (const url of GAME_SITES) if (!html.includes(`<a href="${url}"`)) p(`missing link to ${url}`);
  const h1s = html.match(/<h1[\s>]/g) ?? [];
  if (h1s.length !== 1) p(`expected one <h1>, found ${h1s.length}`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  if (title.length < 15 || title.length > 75) p(`title length ${title.length}: "${title}"`);
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  if (!is404 && (desc.length < 70 || desc.length > 175)) p(`description length ${desc.length}`);
  if (!/<html lang="en"/.test(html)) p('missing html lang');
  const noindex = /<meta name="robots" content="noindex/.test(html);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!noindex) {
    if (!canonical) p('missing canonical');
    else {
      const expected = `${ORIGIN}${rel.replace(/index\.html$/, '')}`;
      if (canonical !== expected) p(`canonical ${canonical} should be ${expected}`);
      indexable.add(canonical);
    }
  } else if (!is404) p('unexpected noindex');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(m[1]);
      const graph = data['@graph'] ?? [data];
      const types = graph.map((n) => [].concat(n['@type'])[0]);
      const of = (t) => graph.find((n) => [].concat(n['@type'])[0] === t);
      const [, , id, sub] = rel.split('/');
      const isProduct = appIds.has(id) && sub === 'index.html';
      if (isProduct) {
        // Every app page shows both stores: a link where the app is public, and "soon" where it is not.
        const links = html.match(/<ul class="store-links store-links-large[\s\S]*?<\/ul>/)?.[0] ?? '';
        for (const [store, url] of [
          ['App Store', appStoreFacts[id]?.storeUrl],
          ['Google Play', playLive[id]],
        ]) {
          if (url ? !links.includes(`href="${url}"`) : !links.includes(`${store}: soon`))
            p(`store links must show ${store} ${url ?? 'as soon'}`);
        }
        const app = of('MobileApplication');
        if (!app) p('product page without MobileApplication');
        else {
          if (!app.featureList?.length) p('MobileApplication without featureList');
          if (app.offers && !app.installUrl) p('Offer on an app that has no store URL');
        }
        if ((of('FAQPage')?.mainEntity?.length ?? 0) < 4)
          p('product page FAQPage needs at least 4 questions');
        if ((of('BreadcrumbList')?.itemListElement?.length ?? 0) !== 3)
          p('product page breadcrumb should have 3 items');
      }
      if (appIds.has(id) && sub === 'support') {
        const asked = (html.split('class="faq-list"')[1]?.match(/<section>\s*<h2>/g) ?? []).length;
        const faq = of('FAQPage')?.mainEntity?.length ?? 0;
        if (asked && faq !== asked) p(`support FAQPage has ${faq} questions, page shows ${asked}`);
      }
      if (
        types.includes('FAQPage') &&
        !html.includes(of('FAQPage').mainEntity?.[0]?.name?.slice(0, 20) ?? '\u0000')
      ) {
        p('FAQPage questions are not visible on the page');
      }
      for (const node of graph) {
        if (!node['@type']) p('JSON-LD node without @type');
        if (node['@id']) definedIds.add(node['@id']);
      }
      if (!graph.some((n) => /Page$/.test([].concat(n['@type'])[0]))) p('JSON-LD has no page node');
      // Every {"@id": ...} reference must point to a node defined on this page or another page of the site.
      for (const r of m[1].matchAll(/\{"@id":"([^"]+)"\}/g)) idRefs.push([rel, r[1]]);
    } catch (e) {
      p(`invalid JSON-LD (${e.message})`);
    }
  }
  for (const m of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    const href = m[1];
    if (href.startsWith('#') || href.startsWith('mailto:') || /^https?:/.test(href)) {
      if (href.startsWith(`${ORIGIN}${BASE}/`) && resolvePath(href.slice(ORIGIN.length)) === null)
        p(`broken link ${href}`);
      continue;
    }
    if (href.startsWith('/') && resolvePath(href) === null) p(`broken link ${href}`);
  }
  for (const m of html.matchAll(/<img ([^>]+)>/g)) {
    const attrs = m[1];
    const src = attrs.match(/src="([^"]+)"/)?.[1] ?? '';
    if (!/\balt="/.test(attrs)) p(`image without alt: ${src}`);
    if (!/\bwidth="\d+"/.test(attrs) || !/\bheight="\d+"/.test(attrs))
      p(`image without width/height: ${src}`);
    if (src.startsWith('/') && resolvePath(src) === null) p(`missing image ${src}`);
  }
}

for (const [rel, id] of idRefs)
  if (!definedIds.has(id)) problems.push(`${rel}: JSON-LD reference to undefined node ${id}`);

const sitemap = readFileSync(join(root, 'apps', 'sitemap.xml'), 'utf8');
const listed = new Set(
  [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1])
    .filter((u) => !/\.(png|webp|jpg)$/.test(u)),
);
for (const u of indexable) if (!listed.has(u)) problems.push(`sitemap: missing ${u}`);
for (const u of listed)
  if (!indexable.has(u)) problems.push(`sitemap: lists ${u}, which is not an indexable page`);
for (const m of sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g))
  if (resolvePath(m[1].slice(ORIGIN.length)) === null)
    problems.push(`sitemap: missing image ${m[1]}`);
if (/<lastmod>(?!\d{4}-\d{2}-\d{2}<)/.test(sitemap)) problems.push('sitemap: malformed lastmod');

for (const txt of ['llms.txt', 'llms-full.txt']) {
  const body = readFileSync(join(root, 'apps', txt), 'utf8');
  for (const m of body.matchAll(/\]\((https:\/\/runlumi\.app\/apps\/[^)]*)\)/g))
    if (resolvePath(m[1].slice(ORIGIN.length)) === null)
      problems.push(`${txt}: broken link ${m[1]}`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s) in ${pages.length} pages`);
  process.exit(1);
}
console.log(`site: ${pages.length} pages, ${indexable.size} indexable, all checks passed`);
