# Tini Apps website

Astro site for `https://runlumi.app/apps`, deployed as a Cloudflare Worker. It has
a hub page, one page per app with privacy and support pages, audience collection
pages under `/for/`, an About and press page, and machine-readable files for search
engines and AI assistants (`sitemap.xml`, `llms.txt`, `llms-full.txt`). It adds no
analytics, forms, accounts, or advertising.

## Local use

From the repository root (Astro needs Node 22.23.4 or later):

```sh
npm run site:dev
npm run site:build
npm run site:verify
npm run site:preview
```

## How the pages are built

| Source | What it holds |
| --- | --- |
| `src/data/catalog.json` | Names, descriptions and store IDs, generated from each app's store config by `npm run site:catalog`. |
| `src/data/store-facts.json` | Public App Store facts for live apps (version, size, languages, release dates, screenshots in `public/shots/`). Refresh with `npm run site:facts`, which needs network access and replaces nothing until every download succeeds. An app the lookup stops returning keeps its facts until you run it with `-- --prune`. An app counts as live once it appears here. |
| `src/content/apps/<id>.json` | The answer-first copy for each app page: H1, a short answer, key facts, who it suits and does not suit, three steps, FAQ and related apps. |
| `src/data/collections.ts` | The audience collections, their buying criteria and member apps. |
| `src/pages/<id>/index.astro` | The app's lede, feature sections and Free/Pro and limits sections, passed into `components/product/ProductPage.astro`. |
| `src/lib/schema.ts` | JSON-LD: Organization, WebSite, MobileApplication, BreadcrumbList, FAQPage and ItemList, linked by stable `@id`s. |

Content rules are checked by `scripts/check-content.mjs`, which runs before every
build: copy lengths, an answer that starts with "<Name> is", a free and an offline
question in every FAQ, valid related apps, and banned superlatives and compliance
claims. Keep store claims factual. Do not claim Android availability, certification
or legal compliance, and do not name competitors.

`scripts/check-site.mjs` (`npm run site:verify`) checks the built site: one H1 per
page, title and description lengths, canonical URLs, JSON-LD that parses and links
to defined nodes, internal links and images that resolve, image sizes and alt text,
and a sitemap that lists exactly the indexable pages.

## Adding an app

1. Add the app to its store config and run `npm run site:catalog`.
2. Write `src/content/apps/<id>.json` and add the ID to a collection in `src/data/collections.ts`.
3. Create `src/pages/<id>/index.astro`, `privacy.astro` and `support.astro`.
4. After it goes live, run `npm run site:facts` to add its store facts and screenshots.
5. Run `npm run site:build && npm run site:verify`.

## Deploy

The Worker binds the custom domain `runlumi.app/apps`. The public privacy and
support contact is committed in `src/data/contact.json`; set `PUBLIC_SUPPORT_EMAIL`
only to override it for a build. The privacy page displays a pre-release notice if
neither is set, and `site:deploy` refuses to run without a valid address. The compatibility date is pinned to the newest date supported by the
age-eligible local Worker runtime. Update it after upgrading Wrangler and its
runtime. Confirm the contact, policy text, and Cloudflare zone before running:

```sh
npx wrangler whoami
npm run site:deploy
```

`site:deploy` builds, runs `site:verify` and only then deploys. After a deploy, run `npm run site:indexnow` to
ask Bing and the other IndexNow search engines to recrawl the sitemap's pages (pass paths such as `/gridwell/`
to submit only those). Its key file, `public/<key>.txt`, is public by design; keep it deployed. Security headers
and image cache rules are in `public/_headers`.

Do not put Cloudflare tokens in this repository. Use `wrangler login` for local
authorization or a secured `CLOUDFLARE_API_TOKEN` in automation.
