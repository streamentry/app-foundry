#!/usr/bin/env node
/**
 * Upload an Android App Bundle to Google Play and update the en-US listing text, through the Play Developer API.
 *
 * Usage: node scripts/store/play-upload.mjs <app-id> <path.aab> [--track internal|production] [--draft] [--commit]
 *
 * - The app must already exist in Play Console (created in the web UI) with its package name.
 * - Credentials: GOOGLE_PLAY_SA = path to a service-account JSON with release rights for the app. Never commit it.
 * - Listing text comes from apps/<app-id>/store/play.json: { title ≤30, shortDescription ≤80, fullDescription ≤4000 }.
 * - Translated listings come from apps/<app-id>/store-locales.cjs when its entries carry playTitle, playShort and
 *   playFull. App Store locale keys are mapped to Play language codes (PLAY_LANGUAGE below).
 * - Graphics come from apps/<app-id>/store/play/ when present: icon-512.png, feature-1024x500.png and phone/*.png
 *   (each image type is replaced as a whole on the en-US listing; translated listings fall back to it).
 * - Without --commit the edit is validated and discarded (dry run). Production releases roll out at 100%.
 * - --draft creates the release as a draft. Play requires it while the app has never been published ("draft app");
 *   the release is then rolled out from Play Console once the app's setup (content rating, data safety, etc.) is done.
 * - Run outside an agent sandbox: Node must reach oauth2.googleapis.com and androidpublisher.googleapis.com.
 */
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const UPLOAD = 'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications';

function fail(message) {
  console.error(`play-upload: ${message}`);
  process.exit(1);
}

const [appId, aabPath, ...rest] = process.argv.slice(2);
if (!appId || !aabPath)
  fail('usage: play-upload.mjs <app-id> <path.aab> [--track internal|production] [--commit]');
const trackIndex = rest.indexOf('--track');
const track = trackIndex >= 0 ? rest[trackIndex + 1] : 'internal';
if (!['internal', 'alpha', 'beta', 'production'].includes(track)) fail(`unknown track ${track}`);
const commit = rest.includes('--commit');
const status = rest.includes('--draft') ? 'draft' : 'completed';

const root = new URL('../..', import.meta.url).pathname;
const appJson = JSON.parse(readFileSync(join(root, 'apps', appId, 'app.json'), 'utf8')).expo;
const pkg = appJson?.android?.package;
if (!pkg) fail(`apps/${appId}/app.json has no android.package`);
const listing = JSON.parse(readFileSync(join(root, 'apps', appId, 'store', 'play.json'), 'utf8'));
for (const [field, max] of [
  ['title', 30],
  ['shortDescription', 80],
  ['fullDescription', 4000],
]) {
  if (typeof listing[field] !== 'string' || !listing[field].trim())
    fail(`store/play.json: ${field} is missing`);
  if (listing[field].length > max)
    fail(`store/play.json: ${field} is ${listing[field].length} characters (max ${max})`);
}

/** App Store Connect locale → Google Play language code. */
const PLAY_LANGUAGE = {
  'de-DE': 'de-DE',
  'fr-FR': 'fr-FR',
  'fr-CA': 'fr-CA',
  'es-ES': 'es-ES',
  'es-MX': 'es-419',
  'pt-BR': 'pt-BR',
  'pt-PT': 'pt-PT',
  it: 'it-IT',
  'nl-NL': 'nl-NL',
  sv: 'sv-SE',
  da: 'da-DK',
  no: 'no-NO',
  fi: 'fi-FI',
  pl: 'pl-PL',
  'en-GB': 'en-GB',
  'en-AU': 'en-AU',
  'en-CA': 'en-CA',
  ja: 'ja-JP',
  ko: 'ko-KR',
  'zh-Hans': 'zh-CN',
  'zh-Hant': 'zh-TW',
  tr: 'tr-TR',
  id: 'id',
  vi: 'vi',
  th: 'th',
  ms: 'ms',
  cs: 'cs-CZ',
  ro: 'ro',
  hu: 'hu-HU',
  uk: 'uk',
  el: 'el-GR',
  he: 'iw-IL',
  'ar-SA': 'ar',
  hi: 'hi-IN',
  ca: 'ca',
  hr: 'hr',
  sk: 'sk',
  ru: 'ru-RU',
  'bn-BD': 'bn-BD',
  'gu-IN': 'gu',
  'kn-IN': 'kn-IN',
  'ml-IN': 'ml-IN',
  'mr-IN': 'mr-IN',
  'pa-IN': 'pa',
  'sl-SI': 'sl',
  'ta-IN': 'ta-IN',
  'te-IN': 'te-IN',
  'ur-PK': 'ur',
};
/** Languages Google Play lists and the App Store does not; store-locales.cjs names these by their Play code. */
const PLAY_ONLY = new Set(
  (
    'af am az-AZ be bg et eu-ES fa fil gl-ES hy-AM is-IS ka-GE kk km-KH ky-KG lo-LA lt lv mk-MK mn-MN my-MM ' +
    'ne-NP rm si-LK sq sr sw'
  ).split(' '),
);
const localesFile = join(root, 'apps', appId, 'store-locales.cjs');
const translated = [];
if (existsSync(localesFile)) {
  for (const [locale, l] of Object.entries(createRequire(import.meta.url)(localesFile))) {
    if (!l.playTitle) continue;
    const language = PLAY_LANGUAGE[locale] ?? (PLAY_ONLY.has(locale) ? locale : undefined);
    if (!language) fail(`store-locales.cjs: no Play language code for ${locale}`);
    const entry = {
      language,
      title: l.playTitle,
      shortDescription: l.playShort,
      fullDescription: l.playFull,
    };
    for (const [field, max] of [
      ['title', 30],
      ['shortDescription', 80],
      ['fullDescription', 4000],
    ]) {
      if (typeof entry[field] !== 'string' || !entry[field].trim())
        fail(`store-locales.cjs ${locale}: ${field} is missing`);
      if (entry[field].length > max)
        fail(
          `store-locales.cjs ${locale}: ${field} is ${entry[field].length} characters (max ${max})`,
        );
    }
    translated.push(entry);
  }
}

const saPath = process.env.GOOGLE_PLAY_SA;
if (!saPath) fail('set GOOGLE_PLAY_SA to the service-account JSON path');
const sa = JSON.parse(readFileSync(saPath, 'utf8'));

async function accessToken() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) fail(`token request failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

const token = await accessToken();
async function call(method, url, body, contentType = 'application/json') {
  let res;
  // Play's API returns occasional 5xx (UNAVAILABLE) under load: retry those with backoff.
  for (let attempt = 1; ; attempt++) {
    res = await fetch(url, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body ? { 'content-type': contentType } : {}),
      },
      body: body && contentType === 'application/json' ? JSON.stringify(body) : body,
    });
    if (res.status < 500 || attempt === 5) break;
    await new Promise((r) => setTimeout(r, attempt * 2000));
  }
  const text = await res.text();
  if (!res.ok)
    fail(`${method} ${url.replace(API, '').replace(UPLOAD, '')} → ${res.status} ${text}`);
  return text ? JSON.parse(text) : {};
}

const edit = await call('POST', `${API}/${pkg}/edits`, {});
const base = `${API}/${pkg}/edits/${edit.id}`;
console.log(`edit ${edit.id} for ${pkg}`);

const bundle = await call(
  'POST',
  `${UPLOAD}/${pkg}/edits/${edit.id}/bundles?uploadType=media`,
  readFileSync(aabPath),
  'application/octet-stream',
);
console.log(`uploaded bundle versionCode ${bundle.versionCode}`);

await call('PUT', `${base}/tracks/${track}`, {
  track,
  releases: [
    {
      name: `${appJson.version} (${bundle.versionCode})`,
      versionCodes: [String(bundle.versionCode)],
      status,
    },
  ],
});
console.log(`track ${track}: ${appJson.version} (${bundle.versionCode}) ${status}`);

await call('PUT', `${base}/listings/en-US`, { language: 'en-US', ...listing });
console.log('listing en-US updated');
for (const entry of translated) await call('PUT', `${base}/listings/${entry.language}`, entry);
if (translated.length)
  console.log(`translated listings updated: ${translated.map((e) => e.language).join(' ')}`);

const art = join(root, 'apps', appId, 'store', 'play');
if (existsSync(art)) {
  const phone = join(art, 'phone');
  const images = [
    ['icon', [join(art, 'icon-512.png')]],
    ['featureGraphic', [join(art, 'feature-1024x500.png')]],
    [
      'phoneScreenshots',
      existsSync(phone)
        ? readdirSync(phone)
            .filter((f) => f.endsWith('.png'))
            .sort()
            .map((f) => join(phone, f))
        : [],
    ],
  ];
  for (const [type, files] of images) {
    const present = files.filter((f) => existsSync(f));
    if (!present.length) continue;
    await call('DELETE', `${base}/listings/en-US/${type}`);
    for (const f of present)
      await call(
        'POST',
        `${UPLOAD}/${pkg}/edits/${edit.id}/listings/en-US/${type}?uploadType=media`,
        readFileSync(f),
        'image/png',
      );
    console.log(`en-US ${type}: ${present.length} image(s)`);
  }
}

if (commit) {
  await call('POST', `${base}:commit`);
  console.log('committed');
} else {
  await call('POST', `${base}:validate`);
  await call('DELETE', base);
  console.log('validated and discarded (dry run; pass --commit to publish)');
}
