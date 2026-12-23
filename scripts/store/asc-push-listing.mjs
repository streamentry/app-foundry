#!/usr/bin/env node
// Push an app's App Store listing straight to the App Store Connect API, without an EAS project.
// Use it when `eas metadata:push` cannot run, for example when the Expo account has no free project slot.
//
// Usage: node scripts/store/asc-push-listing.mjs [--push] <app-id>
//   Without --push it is a dry run: it reads App Store Connect and prints what it would change.
//
// Reads the same source as push-listings.sh: apps/<id>/store.config.js (apple.*) and
// apps/<id>/store/screenshots/<displayType>/*.png. Sets, for en-US: name, subtitle, privacy URL, description,
// keywords, promotional text, marketing and support URLs, categories, copyright, release type, the App Review
// details and the screenshots (a set that differs is replaced). Every other locale in apple.info (from the app's
// store-locales.cjs) gets its own name, subtitle, privacy URL, description, keywords, promotional text and URLs;
// and its own screenshots from store/localized/<language>/<displayType>/ when they were made there with
// capture-screenshots.mjs and frame-screenshots.swift, the en-US ones otherwise. The ASC key and the review contact come from the
// environment (ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH, ASC_REVIEW_*), never the repo. See docs/PUBLISH-IOS.md.
import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const API = 'https://api.appstoreconnect.apple.com';
const LOCALE = 'en-US';
const b64url = (buf) => Buffer.from(buf).toString('base64url');

function token() {
  for (const v of ['ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_KEY_PATH']) {
    if (!process.env[v]) throw new Error(`${v} is not set`);
  }
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: process.env.ASC_KEY_ID, typ: 'JWT' }));
  const body = b64url(
    JSON.stringify({
      iss: process.env.ASC_ISSUER_ID,
      iat: now,
      exp: now + 1100,
      aud: 'appstoreconnect-v1',
    }),
  );
  const key = createPrivateKey(readFileSync(process.env.ASC_KEY_PATH, 'utf8'));
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64url(sig)}`;
}

// A token lasts 1100 seconds and a listing with many languages takes longer, so a new one is made in time.
const TOKEN_RENEW_MS = 900_000;
let cachedToken = '';
let tokenMadeAt = 0;
async function asc(method, path, body) {
  if (!cachedToken || Date.now() - tokenMadeAt > TOKEN_RENEW_MS) {
    cachedToken = token();
    tokenMadeAt = Date.now();
  }
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${cachedToken}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 600)}`);
  return text ? JSON.parse(text) : {};
}

const patch = (type, id, attributes, relationships) =>
  asc('PATCH', `/v1/${type}/${id}`, {
    data: { type, id, attributes, ...(relationships && { relationships }) },
  });

/** The PNG files in <folder>/<display type>/, in name order. */
function shotsIn(folder) {
  if (!existsSync(folder)) return [];
  const types = readdirSync(folder).filter((type) => type.startsWith('APP_'));
  return types.sort().map((type) => ({
    type,
    files: readdirSync(join(folder, type))
      .filter((f) => f.endsWith('.png'))
      .sort()
      .map((f) => join(folder, type, f)),
  }));
}

function loadListing(app) {
  const dir = join(ROOT, 'apps', app);
  const req = createRequire(join(dir, 'package.json'));
  const raw = req(join(dir, 'store.config.js'));
  const apple = (typeof raw === 'function' ? raw() : raw).apple;
  const info = apple.info[LOCALE];
  const ascAppId = JSON.parse(readFileSync(join(dir, 'eas.json'), 'utf8')).submit.production.ios
    .ascAppId;
  const shots = shotsIn(join(dir, 'store', 'screenshots'));
  // Translated screenshots, when scripts/store/frame-screenshots.swift has made them (Git ignores the folder).
  const localized = {};
  for (const locale of Object.keys(apple.info).filter((l) => l !== LOCALE)) {
    const folder = [locale, locale === 'no' ? 'nb' : locale.split('-')[0]]
      .map((language) => join(dir, 'store', 'localized', language))
      .find((f) => existsSync(f));
    if (folder) localized[locale] = shotsIn(folder);
  }
  return { dir, ascAppId: String(ascAppId), apple, info, shots, localized };
}

async function openVersion(ascAppId) {
  const vers = (
    await asc('GET', `/v1/apps/${ascAppId}/appStoreVersions?filter[platform]=IOS&limit=10`)
  ).data;
  // Editable states: a new version, or one pulled from or rejected by App Review.
  const editable = [
    'PREPARE_FOR_SUBMISSION',
    'DEVELOPER_REJECTED',
    'REJECTED',
    'METADATA_REJECTED',
  ];
  const ver = vers.find((v) => editable.includes(v.attributes.appStoreState));
  if (!ver) throw new Error(`no editable version (${vers.map((v) => v.attributes.appStoreState)})`);
  return ver;
}

async function editableAppInfo(ascAppId) {
  const infos = (await asc('GET', `/v1/apps/${ascAppId}/appInfos`)).data;
  return (
    infos.find((i) => !['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE'].includes(i.attributes.state)) ??
    infos[0]
  );
}

async function localization(
  listPath,
  createType,
  parentRel,
  parentType,
  parentId,
  locale = LOCALE,
  createAttributes = {},
) {
  const found = (await asc('GET', `${listPath}?limit=200`)).data.find(
    (l) => l.attributes.locale === locale,
  );
  if (found) return found.id;
  const made = await asc('POST', `/v1/${createType}`, {
    data: {
      type: createType,
      attributes: { locale, ...createAttributes },
      relationships: { [parentRel]: { data: { type: parentType, id: parentId } } },
    },
  });
  return made.data.id;
}

async function pushInfo(info, appInfo, l) {
  const locId = await localization(
    `/v1/appInfos/${appInfo.id}/appInfoLocalizations`,
    'appInfoLocalizations',
    'appInfo',
    'appInfos',
    appInfo.id,
  );
  await patch('appInfoLocalizations', locId, {
    name: l.info.title,
    subtitle: l.info.subtitle,
    privacyPolicyUrl: l.info.privacyPolicyUrl,
  });
  // A category is an id, or (games, as in EAS metadata) [category, subcategoryOne, subcategoryTwo].
  const [primary, secondary] = (l.apple.categories ?? []).map((c) => (Array.isArray(c) ? c : [c]));
  const cat = (id) => (id ? { data: { type: 'appCategories', id } } : { data: null });
  await patch('appInfos', appInfo.id, undefined, {
    primaryCategory: cat(primary?.[0]),
    primarySubcategoryOne: cat(primary?.[1]),
    primarySubcategoryTwo: cat(primary?.[2]),
    secondaryCategory: cat(secondary?.[0]),
    secondarySubcategoryOne: cat(secondary?.[1]),
    secondarySubcategoryTwo: cat(secondary?.[2]),
  });
}

async function pushVersion(ver, l) {
  const rel = l.apple.release ?? {};
  await patch('appStoreVersions', ver.id, {
    copyright: l.apple.copyright,
    releaseType: rel.automaticRelease === false ? 'MANUAL' : 'AFTER_APPROVAL',
  });
  const locId = await localization(
    `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`,
    'appStoreVersionLocalizations',
    'appStoreVersion',
    'appStoreVersions',
    ver.id,
  );
  await patch('appStoreVersionLocalizations', locId, {
    description: l.info.description,
    keywords: l.info.keywords.join(','),
    promotionalText: l.info.promoText,
    marketingUrl: l.info.marketingUrl,
    supportUrl: l.info.supportUrl,
    ...(l.info.releaseNotes ? { whatsNew: l.info.releaseNotes } : {}),
  });
  return locId;
}

/** Pushes every translated listing in apple.info: app-info name, subtitle and privacy URL plus version text. */
async function pushLocales(ver, appInfo, l) {
  const locales = Object.keys(l.apple.info).filter((locale) => locale !== LOCALE);
  for (const locale of locales) {
    const info = l.apple.info[locale];
    const infoLoc = await localization(
      `/v1/appInfos/${appInfo.id}/appInfoLocalizations`,
      'appInfoLocalizations',
      'appInfo',
      'appInfos',
      appInfo.id,
      locale,
      { name: info.title },
    );
    await patch('appInfoLocalizations', infoLoc, {
      name: info.title,
      subtitle: info.subtitle,
      privacyPolicyUrl: info.privacyPolicyUrl,
    });
    const verLoc = await localization(
      `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`,
      'appStoreVersionLocalizations',
      'appStoreVersion',
      'appStoreVersions',
      ver.id,
      locale,
    );
    await patch('appStoreVersionLocalizations', verLoc, {
      description: info.description,
      keywords: info.keywords.join(','),
      promotionalText: info.promoText,
      marketingUrl: info.marketingUrl,
      supportUrl: info.supportUrl,
      ...(info.releaseNotes ? { whatsNew: info.releaseNotes } : {}),
    });
  }
  return locales;
}

/** Replaces the screenshots of every translated listing that has its own; the rest show the en-US ones. */
async function pushLocalizedShots(ver, localized) {
  for (const [locale, shots] of Object.entries(localized)) {
    const locId = await localization(
      `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`,
      'appStoreVersionLocalizations',
      'appStoreVersion',
      'appStoreVersions',
      ver.id,
      locale,
    );
    console.log(` ${locale}`);
    await pushShots(locId, shots);
  }
}

async function pushReview(ver, review) {
  const attributes = {
    contactFirstName: review.firstName,
    contactLastName: review.lastName,
    contactPhone: review.phone,
    contactEmail: review.email,
    demoAccountRequired: Boolean(review.demoRequired),
    notes: review.notes,
  };
  let existing = null;
  try {
    existing = (await asc('GET', `/v1/appStoreVersions/${ver.id}/appStoreReviewDetail`)).data;
  } catch {
    existing = null;
  }
  if (existing) return patch('appStoreReviewDetails', existing.id, attributes);
  return asc('POST', '/v1/appStoreReviewDetails', {
    data: {
      type: 'appStoreReviewDetails',
      attributes,
      relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } },
    },
  });
}

async function uploadShot(setId, file) {
  const bytes = readFileSync(file);
  const name = file.split('/').pop();
  const made = await asc('POST', '/v1/appScreenshots', {
    data: {
      type: 'appScreenshots',
      attributes: { fileName: name, fileSize: bytes.length },
      relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: setId } } },
    },
  });
  for (const op of made.data.attributes.uploadOperations) {
    const headers = Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value]));
    const res = await fetch(op.url, {
      method: op.method,
      headers,
      body: bytes.subarray(op.offset, op.offset + op.length),
    });
    if (!res.ok) throw new Error(`upload ${name} -> ${res.status}`);
  }
  const md5 = createHash('md5').update(bytes).digest('hex');
  await patch('appScreenshots', made.data.id, { uploaded: true, sourceFileChecksum: md5 });
}

/** True when the set already holds exactly these files, in this order and processed; then a repeated run skips it. */
const holdsFiles = (uploaded, files) =>
  uploaded.length === files.length &&
  uploaded.every(
    ({ attributes }, i) =>
      attributes.assetDeliveryState?.state === 'COMPLETE' &&
      attributes.sourceFileChecksum ===
        createHash('md5').update(readFileSync(files[i])).digest('hex'),
  );

async function pushShots(locId, shots) {
  const sets = (await asc('GET', `/v1/appStoreVersionLocalizations/${locId}/appScreenshotSets`))
    .data;
  for (const { type, files } of shots) {
    let set = sets.find((s) => s.attributes.screenshotDisplayType === type);
    if (set) {
      const old = (await asc('GET', `/v1/appScreenshotSets/${set.id}/appScreenshots`)).data;
      if (holdsFiles(old, files)) {
        console.log(`  ${type}: ${files.length} screenshots, already there`);
        continue;
      }
      for (const s of old) await asc('DELETE', `/v1/appScreenshots/${s.id}`);
    } else {
      set = (
        await asc('POST', '/v1/appScreenshotSets', {
          data: {
            type: 'appScreenshotSets',
            attributes: { screenshotDisplayType: type },
            relationships: {
              appStoreVersionLocalization: {
                data: { type: 'appStoreVersionLocalizations', id: locId },
              },
            },
          },
        })
      ).data;
    }
    for (const f of files) await uploadShot(set.id, f);
    console.log(`  ${type}: ${files.length} screenshots`);
  }
}

async function main(argv) {
  const push = argv.includes('--push');
  const [app] = argv.filter((a) => !a.startsWith('--'));
  if (!app) throw new Error('usage: asc-push-listing.mjs [--push] <app-id>');
  const l = loadListing(app);
  const ver = await openVersion(l.ascAppId);
  const appInfo = await editableAppInfo(l.ascAppId);
  const shotCount = l.shots.map((s) => `${s.type}×${s.files.length}`).join(', ');
  const localeCount = Object.keys(l.apple.info).length - 1;
  const what = `"${l.info.title}" on ${ver.attributes.versionString}, categories ${l.apple.categories}, ${localeCount} translated listings (${Object.keys(l.localized).length} with their own screenshots), review details, ${shotCount}`;
  if (!push) {
    console.log(`${app}: DRY RUN would set ${what}`);
    return;
  }
  for (const s of [l.shots, ...Object.values(l.localized)].flat()) {
    for (const f of s.files) if (!statSync(f).size) throw new Error(`empty screenshot ${f}`);
  }
  await pushInfo(l.info, appInfo, l);
  console.log(`${app}: name, subtitle, privacy URL, categories set`);
  const locId = await pushVersion(ver, l);
  console.log(`${app}: description, keywords, promo text, URLs, copyright, release type set`);
  const locales = await pushLocales(ver, appInfo, l);
  if (locales.length) console.log(`${app}: ${locales.length} translated listings set`);
  await pushReview(ver, l.apple.review);
  console.log(`${app}: App Review details set`);
  await pushShots(locId, l.shots);
  await pushLocalizedShots(ver, l.localized);
  console.log(`${app}: listing pushed`);
}

main(process.argv.slice(2)).catch((err) => {
  console.error(`FAIL ${err.message}`);
  process.exit(1);
});
