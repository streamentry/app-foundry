// Prints the App Store state of every Tini app as JSON. Needs ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH (never committed).
// Usage: node site/scripts/fetch-store-state.mjs > site/src/data/store-state.json
import { createSign, createPrivateKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
const kid = process.env.ASC_KEY_ID, iss = process.env.ASC_ISSUER_ID;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const head = b64({ alg: 'ES256', kid, typ: 'JWT' }), now = Math.floor(Date.now() / 1000);
const body = b64({ iss, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key: createPrivateKey(readFileSync(process.env.ASC_KEY_PATH)), dsaEncoding: 'ieee-p1363' }).toString('base64url');
const h = { Authorization: `Bearer ${head}.${body}.${sig}` };
const out = {};
const apps = await fetch('https://api.appstoreconnect.apple.com/v1/apps?limit=200&fields[apps]=bundleId', { headers: h }).then((r) => r.json());
for (const a of apps.data) {
  if (!a.attributes.bundleId.startsWith('app.runlumi.tiniapps.')) continue;
  const v = await fetch(`https://api.appstoreconnect.apple.com/v1/apps/${a.id}/appStoreVersions?limit=1&fields[appStoreVersions]=appStoreState,versionString`, { headers: h }).then((r) => r.json());
  out[a.attributes.bundleId.replace('app.runlumi.tiniapps.', '')] = { id: a.id, state: v.data?.[0]?.attributes?.appStoreState ?? null };
}
console.log(JSON.stringify(out, null, 2));
