#!/usr/bin/env node
// Attach an app's processed build to its open App Store version and submit it for App Review.
//
// Usage: node scripts/store/asc-submit-review.mjs [--submit] <app-id> [app-id ...]
//   Without --submit it is a dry run: it checks and prints what it would do, and changes nothing.
//
// The app's ASC id comes from apps/<id>/eas.json (submit.production.ios.ascAppId), the version from
// apps/<id>/app.json (expo.version) and the build from apps/<id>/app.json (expo.ios.buildNumber). Only a build with
// exactly that number and processingState VALID is attached; anything else is refused.
//
// Credentials come from the environment, never the repo: ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH (the .p8 file
// of an App Store Connect API key with the App Manager role). See docs/PUBLISH-IOS.md.
// With --submit it first sets the age rating (all NONE/false, 4+), which eas metadata:push cannot send.
// Adapted from game-foundry tools/store_catalog/asc_submit.py. No dependencies: the ES256 JWT uses node:crypto.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const API = 'https://api.appstoreconnect.apple.com';
const OPEN_STATES = new Set(['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED']);

const b64url = (buf) => Buffer.from(buf).toString('base64url');

function token() {
  for (const v of ['ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_KEY_PATH']) {
    if (!process.env[v]) throw new Error(`${v} is not set`);
  }
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: process.env.ASC_KEY_ID, typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: process.env.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
  const key = createPrivateKey(readFileSync(process.env.ASC_KEY_PATH, 'utf8'));
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64url(sig)}`;
}

let cachedToken = '';
async function asc(method, path, body) {
  cachedToken ||= token();
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${cachedToken}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : {};
}

const rel = (type, id) => ({ data: { type, id } });

// Age rating for an offline record keeper: every content item NONE and every capability false (4+). These match
// ADVISORY_NONE in scripts/apple-store-metadata.cjs plus the newer answers eas-cli does not send. Only keys that
// App Store Connect returns are written, so a renamed or retired question cannot break the PATCH.
const AGE_ENUMS = ['alcoholTobaccoOrDrugUseOrReferences', 'contests', 'gamblingSimulated', 'gunsOrOtherWeapons',
  'horrorOrFearThemes', 'matureOrSuggestiveThemes', 'medicalOrTreatmentInformation', 'profanityOrCrudeHumor',
  'sexualContentGraphicAndNudity', 'sexualContentOrNudity', 'violenceCartoonOrFantasy', 'violenceRealistic',
  'violenceRealisticProlongedGraphicOrSadistic'];
const AGE_BOOLS = ['advertising', 'ageAssurance', 'gambling', 'healthOrWellnessTopics', 'lootBox', 'messagingAndChat',
  'parentalControls', 'unrestrictedWebAccess', 'userGeneratedContent', 'datingAndRelationships', 'sharedLocation',
  'socialMedia', 'socialMediaAgeRestricted'];

async function ageDeclaration(ascAppId) {
  const infos = (await asc('GET', `/v1/apps/${ascAppId}/appInfos`)).data;
  const info = infos.find((i) => (i.attributes.state ?? i.attributes.appStoreState) !== 'READY_FOR_DISTRIBUTION') ?? infos[0];
  if (!info) throw new Error('no appInfo record');
  const age = (await asc('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`)).data;
  const want = {};
  for (const k of AGE_ENUMS) if (k in age.attributes) want[k] = 'NONE';
  for (const k of AGE_BOOLS) if (k in age.attributes) want[k] = false;
  const missing = Object.keys(want).filter((k) => age.attributes[k] !== want[k]);
  return { id: age.id, want, missing };
}

async function setAgeRating(age) {
  if (age.missing.length === 0) return;
  await asc('PATCH', `/v1/ageRatingDeclarations/${age.id}`, { data: { type: 'ageRatingDeclarations', id: age.id, attributes: age.want } });
}

function appConfig(app) {
  const dir = join(ROOT, 'apps', app);
  const expo = JSON.parse(readFileSync(join(dir, 'app.json'), 'utf8')).expo;
  const ascAppId = JSON.parse(readFileSync(join(dir, 'eas.json'), 'utf8')).submit?.production?.ios?.ascAppId;
  if (!ascAppId) throw new Error(`${app}: no submit.production.ios.ascAppId in eas.json`);
  return { ascAppId, version: expo.version, build: String(expo.ios.buildNumber) };
}

async function plan(app) {
  const { ascAppId, version, build } = appConfig(app);
  const versions = (await asc('GET', `/v1/apps/${ascAppId}/appStoreVersions?filter[platform]=IOS`)).data;
  const ver = versions.find((v) => OPEN_STATES.has(v.attributes.appStoreState) && v.attributes.versionString === version);
  if (!ver) {
    const states = versions.map((v) => `${v.attributes.versionString}:${v.attributes.appStoreState}`).join(', ');
    return { ok: false, msg: `no open ${version} version (${states || 'none'})` };
  }
  const q = `filter[app]=${ascAppId}&filter[preReleaseVersion.version]=${version}&filter[version]=${build}&limit=5`;
  const builds = (await asc('GET', `/v1/builds?${q}`)).data;
  const valid = builds.find((b) => b.attributes.processingState === 'VALID');
  if (!valid) {
    const states = builds.map((b) => b.attributes.processingState).join(', ') || 'not uploaded';
    return { ok: false, msg: `build ${version} (${build}) not VALID yet (${states})` };
  }
  const age = await ageDeclaration(ascAppId);
  return { ok: true, ascAppId, version, build, versionId: ver.id, buildId: valid.id, age };
}

async function submit(p) {
  await setAgeRating(p.age);
  await asc('PATCH', `/v1/appStoreVersions/${p.versionId}`, {
    data: { type: 'appStoreVersions', id: p.versionId, relationships: { build: rel('builds', p.buildId) } },
  });
  const ready = (await asc('GET', `/v1/reviewSubmissions?filter[app]=${p.ascAppId}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`)).data;
  const subId = ready[0]?.id ?? (await asc('POST', '/v1/reviewSubmissions', {
    data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', p.ascAppId) } },
  })).data.id;
  const items = (await asc('GET', `/v1/reviewSubmissions/${subId}/items`)).data;
  if (items.length === 0) {
    await asc('POST', '/v1/reviewSubmissionItems', {
      data: {
        type: 'reviewSubmissionItems',
        relationships: { reviewSubmission: rel('reviewSubmissions', subId), appStoreVersion: rel('appStoreVersions', p.versionId) },
      },
    });
  }
  await asc('PATCH', `/v1/reviewSubmissions/${subId}`, { data: { type: 'reviewSubmissions', id: subId, attributes: { submitted: true } } });
  return (await asc('GET', `/v1/reviewSubmissions/${subId}`)).data.attributes.state;
}

async function main(argv) {
  const go = argv.includes('--submit');
  const apps = argv.filter((a) => !a.startsWith('--'));
  if (apps.length === 0) {
    console.error('usage: node scripts/store/asc-submit-review.mjs [--submit] <app-id> [app-id ...]');
    return 2;
  }
  let failed = 0;
  for (const app of apps) {
    try {
      const p = await plan(app);
      if (!p.ok) { console.log(`${app}: SKIP ${p.msg}`); failed += 1; continue; }
      const ageNote = p.age.missing.length ? `set ${p.age.missing.length} age-rating answers to NONE/false, ` : 'age rating already set, ';
      if (!go) { console.log(`${app}: DRY RUN would ${ageNote}attach ${p.version} (${p.build}) and submit for review`); continue; }
      console.log(`${app}: submitted ${p.version} (${p.build}), state ${await submit(p)}`);
    } catch (err) {
      console.log(`${app}: FAIL ${err instanceof Error ? err.message : String(err)}`);
      failed += 1;
    }
  }
  return failed ? 1 : 0;
}

process.exitCode = await main(process.argv.slice(2));
