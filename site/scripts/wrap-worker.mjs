// Post-build: wrap the Astro worker so the legacy host redirects to runlumi.app/apps, and bind the new route.
// The redirect is on by default; REDIRECT_OLD=0 disables it.
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../dist/server/', import.meta.url);
const cfg = JSON.parse(readFileSync(new URL('wrangler.json', dir), 'utf8'));
const redirect = process.env.REDIRECT_OLD !== '0';
writeFileSync(
  new URL('worker.mjs', dir),
  `import app from './entry.mjs';
const LEGACY = 'tiniapps.runlumi.app';
const REDIRECT = ${redirect};
export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (REDIRECT && url.hostname === LEGACY) {
      const rest = url.pathname === '/apps' || url.pathname.startsWith('/apps/') ? url.pathname : '/apps' + url.pathname;
      return Response.redirect('https://runlumi.app' + rest + url.search, 301);
    }
    return app.fetch(request, env, ctx);
  },
};
`,
);
cfg.main = 'worker.mjs';
cfg.routes = [
  { pattern: 'tiniapps.runlumi.app', custom_domain: true },
  { pattern: 'runlumi.app/apps', zone_name: 'runlumi.app' },
  { pattern: 'runlumi.app/apps/*', zone_name: 'runlumi.app' },
];
writeFileSync(new URL('wrangler.json', dir), JSON.stringify(cfg));
console.log(`worker wrapped (legacy redirect ${redirect ? 'ON' : 'off'})`);
