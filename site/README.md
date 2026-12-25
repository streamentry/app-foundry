# Tini Apps website

Astro site for `https://runlumi.app/apps`, deployed as a Cloudflare Worker. It has
a hub page, one page per app with privacy and support pages, audience collection
pages under `/for/`, an About and press page, and machine-readable files for search
engines and AI assistants (`sitemap.xml`, `llms.txt`, `llms-full.txt`). Every public page under `/apps/` uses Google Analytics to count visits. Configured page URLs omit query and fragment values; the site disclosure names Google. The policy in `public/_headers` lists every Google Analytics host, because Google picks one for each visitor; `npm run site:test` and `npm run site:verify` check it. Before the fix of 2026-12-25 it allowed only two of them, and visits sent to the others were never counted: do not compare Google Analytics numbers for `/apps/` from before that release with later ones. The site adds no forms, accounts, or advertising.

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
| `src/data/play-state.json` | Which apps are public on Google Play, and their links. Refresh with `npm run site:play`, which needs network access and writes nothing if a check fails. Run it with `site:facts` after any store release. |
| `src/content/apps/<id>.json` | The answer-first copy for each app page: H1, a short answer, key facts, who it suits and does not suit, three steps, FAQ and related apps. |
| `src/data/collections.ts` | The audience collections, their buying criteria and member apps. |
| `src/data/games.ts` | Links to the sister game sites, `runlumi.app/webgames` and `runlumi.app/games`, shown in every footer and in `llms.txt`. |
| `src/data/sections.ts` | Links to the Windows, developer tool and agent skill sections, shown in every footer, on About and in `llms.txt`. `npm run site:test` checks them. |
| `src/pages/<id>/index.astro` | The app's lede, feature sections and Free/Pro and limits sections, passed into `components/product/ProductPage.astro`. |
| `src/lib/schema.ts` | JSON-LD: Organization, WebSite, MobileApplication, BreadcrumbList, FAQPage and ItemList, linked by stable `@id`s. |

Content rules are checked by `scripts/check-content.mjs`, which runs before every
build: copy lengths, an answer that starts with "<Name> is", a free and an offline
question in every FAQ, valid related apps, and banned superlatives and compliance
claims. Keep store claims factual. Do not write store availability into the content files:
the pages take it from the store data and always show both stores. Do not claim certification
or legal compliance, and do not name competitors.

`scripts/check-site.mjs` (`npm run site:verify`) checks the built site: one H1 per
page, title and description lengths, canonical URLs, JSON-LD that parses and links
to defined nodes, internal links and images that resolve, a link to both game sites on every page, image sizes and alt text,
and a sitemap that lists exactly the indexable pages.

## Adding an app

1. Add the app to its store config and run `npm run site:catalog`.
2. Write `src/content/apps/<id>.json` and add the ID to a collection in `src/data/collections.ts`.
3. Create `src/pages/<id>/index.astro`, `privacy.astro` and `support.astro`.
4. After it goes live, run `npm run site:facts` (App Store facts and screenshots) and `npm run site:play` (Google Play link).
5. Run `npm run site:build && npm run site:verify`.

## Deploy

Pushes to `main` that touch `site/`, `package.json`, `package-lock.json` or the workflow deploy automatically:
`.github/workflows/site-deploy.yml` runs `npm run site:deploy` on GitHub Actions, then smoke-tests the live hub,
legal and app pages, the sitemap, `llms.txt`, a 404 and the `tiniapps.runlumi.app` redirect. It can also be
started by hand (Actions → Website deploy → Run workflow). It needs the repository secrets `CLOUDFLARE_ACCOUNT_ID`
and `CLOUDFLARE_API_TOKEN` (a token for the RunLumi account with Workers Scripts: Edit, and for the `runlumi.app`
zone Workers Routes: Edit plus the permissions Wrangler needs for the `tiniapps.runlumi.app` custom domain).
Without them the deploy step fails with a message saying so. Deploying by hand works as before (below).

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

`site:deploy` builds, runs `site:verify` and only then deploys. It then asks Bing and the other IndexNow search
engines to recrawl the pages the deploy changed. Before deploying it compares the built sitemap with the live one
and saves the new pages, pages whose `lastmod` moved or is today, and removed pages to
`site/.indexnow-pending.json`. After the deploy it waits until the live sitemap matches the build, sends the list
and deletes it. A failed send prints a warning and leaves `site:deploy` passing, because the deploy is live; the
list stays, and the next deploy or `npm run site:indexnow` sends it. The list belongs to the checkout that
deployed, so retry from there.

By hand: `npm run site:indexnow -- --all` sends every page in the live sitemap, `npm run site:indexnow -- /gridwell/`
sends just that page, and `--dry-run` prints the request without sending anything to IndexNow. `--force` sends a
pending list without checking that its deploy is live. The key file, `public/<key>.txt`, is public by design;
keep it deployed, because IndexNow checks it on every request and it limits submissions to URLs under `/apps/`.
Google does not use IndexNow; the sitemap covers it. Security headers and image cache rules are in
`public/_headers`.

Do not put Cloudflare tokens in this repository. Use `wrangler login` for local
authorization or a secured `CLOUDFLARE_API_TOKEN` in automation.
