# TiniGames site

Static Astro site for `https://tinigames.runlumi.app`, served by a Cloudflare Worker and its static asset binding. It describes the studio's work without presenting the Takuzu engineering reference as a released game.

## Local use

Run these commands from the App Foundry repository root, using its existing Astro and Wrangler dependencies:

```sh
./node_modules/.bin/astro dev --root site-tinigames
./node_modules/.bin/astro build --root site-tinigames
./node_modules/.bin/wrangler dev --config site-tinigames/wrangler.jsonc
```

## Deploy

This Worker uses the `tinigames.runlumi.app` custom domain. From the App Foundry repository root:

```sh
./node_modules/.bin/wrangler whoami
./node_modules/.bin/astro build --root site-tinigames
./node_modules/.bin/wrangler deploy --config site-tinigames/wrangler.jsonc
```

Cloudflare will provision the Worker custom domain and certificate. Confirm the account shown by `wrangler whoami` is the intended account before deployment. The site has no secrets, forms, accounts, analytics, or third-party scripts.

The compatibility date is pinned to `2026-11-11`, the newest date supported by the repository's current Wrangler local runtime. Advance it when the local Wrangler runtime is upgraded and the site is rechecked.
