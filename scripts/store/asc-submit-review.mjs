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
// With --submit it first fills in what a new app lacks and eas metadata:push cannot send, each only when unset:
// content rights (no third-party content), a free price, availability (every territory except China) and the age
// rating (all NONE/false, 4+). App Privacy (data usages) has no public API and must be published in App Store Connect with the usage statistics label from docs/TELEMETRY.md (Data Not Linked to You: Usage Data, Identifiers), not "Data Not Collected".
// Adapted from game-foundry tools/store_catalog/asc_submit.py. No dependencies: the ES256 JWT uses node:crypto.
import { createPrivateKey, sign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const API = 'https://api.appstoreconnect.apple.com';
const OPEN_STATES = new Set([
  'PREPARE_FOR_SUBMISSION',
  'DEVELOPER_REJECTED',
  'REJECTED',
  'METADATA_REJECTED',
]);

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

// Apple puts the reasons a version cannot be reviewed in meta.associatedErrors; print every one in full.
function describe(text) {
  try {
    const lines = [];
    for (const e of JSON.parse(text).errors ?? []) {
      lines.push(`${e.code}: ${e.detail ?? e.title}`);
      for (const errs of Object.values(e.meta?.associatedErrors ?? {})) {
        for (const a of errs) lines.push(`  - ${a.code}: ${a.detail ?? a.title}`);
      }
    }
    return lines.length ? lines.join('\n') : text.slice(0, 500);
  } catch {
    return text.slice(0, 500);
  }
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
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${describe(text)}`);
  return text ? JSON.parse(text) : {};
}

const rel = (type, id) => ({ data: { type, id } });

// Age rating for an offline record keeper: every content item NONE and every capability false (4+). These match
// ADVISORY_NONE in scripts/apple-store-metadata.cjs plus the newer answers eas-cli does not send. Only keys that
// App Store Connect returns are written, so a renamed or retired question cannot break the PATCH.
const AGE_ENUMS = [
  'alcoholTobaccoOrDrugUseOrReferences',
  'contests',
  'gamblingSimulated',
  'gunsOrOtherWeapons',
  'horrorOrFearThemes',
  'matureOrSuggestiveThemes',
  'medicalOrTreatmentInformation',
  'profanityOrCrudeHumor',
  'sexualContentGraphicAndNudity',
  'sexualContentOrNudity',
  'violenceCartoonOrFantasy',
  'violenceRealistic',
  'violenceRealisticProlongedGraphicOrSadistic',
];
const AGE_BOOLS = [
  'advertising',
  'ageAssurance',
  'gambling',
  'healthOrWellnessTopics',
  'lootBox',
  'messagingAndChat',
  'parentalControls',
  'unrestrictedWebAccess',
  'userGeneratedContent',
  'datingAndRelationships',
  'sharedLocation',
  'socialMedia',
  'socialMediaAgeRestricted',
];

/** Per-app age-rating answers that differ from the NONE/false default (apps/<id>/store/age-rating.json). */
function ageOverrides(app) {
  const file = join(ROOT, 'apps', app, 'store', 'age-rating.json');
  if (!existsSync(file)) return {};
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  for (const [k, v] of Object.entries(raw)) {
    const ok = AGE_BOOLS.includes(k)
      ? typeof v === 'boolean'
      : AGE_ENUMS.includes(k) && typeof v === 'string';
    if (!ok) throw new Error(`${file}: unknown or mistyped age-rating answer ${k}`);
  }
  return raw;
}

async function ageDeclaration(ascAppId, overrides = {}) {
  const infos = (await asc('GET', `/v1/apps/${ascAppId}/appInfos`)).data;
  const info =
    infos.find(
      (i) => (i.attributes.state ?? i.attributes.appStoreState) !== 'READY_FOR_DISTRIBUTION',
    ) ?? infos[0];
  if (!info) throw new Error('no appInfo record');
  const age = (await asc('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`)).data;
  const want = {};
  for (const k of AGE_ENUMS) if (k in age.attributes) want[k] = 'NONE';
  for (const k of AGE_BOOLS) if (k in age.attributes) want[k] = false;
  for (const [k, v] of Object.entries(overrides)) if (k in age.attributes) want[k] = v;
  const missing = Object.keys(want).filter((k) => age.attributes[k] !== want[k]);
  return { id: age.id, want, missing };
}

// Territories left out of availability. China needs an ICP filing before any app can be listed there.
const EXCLUDED_TERRITORIES = new Set(['CHN']);

async function optional(path) {
  try {
    return (await asc('GET', path)).data ?? null;
  } catch (err) {
    if (err instanceof Error && / -> 404:/.test(err.message)) return null;
    throw err;
  }
}

/** Which one-time App Store declarations a new app still lacks: content rights, a price, availability. */
async function declarations(ascAppId) {
  const app = (await asc('GET', `/v1/apps/${ascAppId}`)).data;
  const schedule = await optional(`/v1/apps/${ascAppId}/appPriceSchedule`);
  const prices = schedule
    ? await optional(`/v1/appPriceSchedules/${schedule.id}/manualPrices?limit=1`)
    : null;
  const availability = await optional(`/v1/apps/${ascAppId}/appAvailabilityV2`);
  const todo = [];
  if (!app.attributes.contentRightsDeclaration) todo.push('content rights');
  if (!prices || prices.length === 0) todo.push('free price');
  if (!availability) todo.push('availability');
  return todo;
}

async function setDeclarations(ascAppId, todo) {
  if (todo.includes('content rights')) {
    await asc('PATCH', `/v1/apps/${ascAppId}`, {
      data: {
        type: 'apps',
        id: ascAppId,
        attributes: { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' },
      },
    });
  }
  if (todo.includes('free price')) {
    const points = (
      await asc('GET', `/v1/apps/${ascAppId}/appPricePoints?filter[territory]=USA&limit=200`)
    ).data;
    const free = points.find((pt) => Number(pt.attributes.customerPrice) === 0);
    if (!free) throw new Error('no free USA price point');
    await asc('POST', '/v1/appPriceSchedules', {
      data: {
        type: 'appPriceSchedules',
        relationships: {
          app: rel('apps', ascAppId),
          baseTerritory: rel('territories', 'USA'),
          manualPrices: { data: [{ type: 'appPrices', id: '${price}' }] },
        },
      },
      included: [
        {
          type: 'appPrices',
          id: '${price}',
          attributes: { startDate: null },
          relationships: { appPricePoint: rel('appPricePoints', free.id) },
        },
      ],
    });
  }
  if (todo.includes('availability')) {
    const territories = (await asc('GET', '/v1/territories?limit=200')).data.map((t) => t.id);
    await asc('POST', '/v2/appAvailabilities', {
      data: {
        type: 'appAvailabilities',
        attributes: { availableInNewTerritories: true },
        relationships: {
          app: rel('apps', ascAppId),
          territoryAvailabilities: {
            data: territories.map((t) => ({ type: 'territoryAvailabilities', id: `\${${t}}` })),
          },
        },
      },
      included: territories.map((t) => ({
        type: 'territoryAvailabilities',
        id: `\${${t}}`,
        attributes: { available: !EXCLUDED_TERRITORIES.has(t) },
        relationships: { territory: rel('territories', t) },
      })),
    });
  }
}

async function setAgeRating(age) {
  if (age.missing.length === 0) return;
  await asc('PATCH', `/v1/ageRatingDeclarations/${age.id}`, {
    data: { type: 'ageRatingDeclarations', id: age.id, attributes: age.want },
  });
}

function appConfig(app) {
  const dir = join(ROOT, 'apps', app);
  const expo = JSON.parse(readFileSync(join(dir, 'app.json'), 'utf8')).expo;
  const ascAppId = JSON.parse(readFileSync(join(dir, 'eas.json'), 'utf8')).submit?.production?.ios
    ?.ascAppId;
  if (!ascAppId) throw new Error(`${app}: no submit.production.ios.ascAppId in eas.json`);
  return { ascAppId, version: expo.version, build: String(expo.ios.buildNumber) };
}

async function plan(app) {
  const { ascAppId, version, build } = appConfig(app);
  const versions = (await asc('GET', `/v1/apps/${ascAppId}/appStoreVersions?filter[platform]=IOS`))
    .data;
  const open = versions.filter((v) => OPEN_STATES.has(v.attributes.appStoreState));
  // A first version that App Store Connect created as "1.0" while the build says "1.0.0": when it is the only
  // open version and still a draft, --submit renames it to the build's version instead of skipping the app.
  const draft =
    open.length === 1 && open[0].attributes.appStoreState === 'PREPARE_FOR_SUBMISSION'
      ? open[0]
      : undefined;
  const ver = open.find((v) => v.attributes.versionString === version) ?? draft;
  const rename =
    ver && ver.attributes.versionString !== version ? ver.attributes.versionString : '';
  if (!ver) {
    const states = versions
      .map((v) => `${v.attributes.versionString}:${v.attributes.appStoreState}`)
      .join(', ');
    return { ok: false, msg: `no open ${version} version (${states || 'none'})` };
  }
  const q = `filter[app]=${ascAppId}&filter[preReleaseVersion.version]=${version}&filter[version]=${build}&limit=5`;
  const builds = (await asc('GET', `/v1/builds?${q}`)).data;
  const valid = builds.find((b) => b.attributes.processingState === 'VALID');
  if (!valid) {
    const states = builds.map((b) => b.attributes.processingState).join(', ') || 'not uploaded';
    return { ok: false, msg: `build ${version} (${build}) not VALID yet (${states})` };
  }
  const age = await ageDeclaration(ascAppId, ageOverrides(app));
  const todo = await declarations(ascAppId);
  return {
    ok: true,
    ascAppId,
    version,
    build,
    rename,
    versionId: ver.id,
    buildId: valid.id,
    age,
    todo,
  };
}

async function submit(p) {
  if (p.rename) {
    await asc('PATCH', `/v1/appStoreVersions/${p.versionId}`, {
      data: { type: 'appStoreVersions', id: p.versionId, attributes: { versionString: p.version } },
    });
  }
  await setDeclarations(p.ascAppId, p.todo);
  await setAgeRating(p.age);
  await asc('PATCH', `/v1/appStoreVersions/${p.versionId}`, {
    data: {
      type: 'appStoreVersions',
      id: p.versionId,
      relationships: { build: rel('builds', p.buildId) },
    },
  });
  const ready = (
    await asc(
      'GET',
      `/v1/reviewSubmissions?filter[app]=${p.ascAppId}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`,
    )
  ).data;
  const subId =
    ready[0]?.id ??
    (
      await asc('POST', '/v1/reviewSubmissions', {
        data: {
          type: 'reviewSubmissions',
          attributes: { platform: 'IOS' },
          relationships: { app: rel('apps', p.ascAppId) },
        },
      })
    ).data.id;
  const items = (await asc('GET', `/v1/reviewSubmissions/${subId}/items`)).data;
  if (items.length === 0) {
    await asc('POST', '/v1/reviewSubmissionItems', {
      data: {
        type: 'reviewSubmissionItems',
        relationships: {
          reviewSubmission: rel('reviewSubmissions', subId),
          appStoreVersion: rel('appStoreVersions', p.versionId),
        },
      },
    });
  }
  await asc('PATCH', `/v1/reviewSubmissions/${subId}`, {
    data: { type: 'reviewSubmissions', id: subId, attributes: { submitted: true } },
  });
  return (await asc('GET', `/v1/reviewSubmissions/${subId}`)).data.attributes.state;
}

async function main(argv) {
  const go = argv.includes('--submit');
  const apps = argv.filter((a) => !a.startsWith('--'));
  if (apps.length === 0) {
    console.error(
      'usage: node scripts/store/asc-submit-review.mjs [--submit] <app-id> [app-id ...]',
    );
    return 2;
  }
  let failed = 0;
  for (const app of apps) {
    try {
      const p = await plan(app);
      if (!p.ok) {
        console.log(`${app}: SKIP ${p.msg}`);
        failed += 1;
        continue;
      }
      const sets = [
        ...(p.rename ? [`version ${p.rename} -> ${p.version}`] : []),
        ...p.todo,
        ...(p.age.missing.length
          ? [
              `${p.age.missing.length} age-rating answers (NONE/false unless store/age-rating.json says otherwise)`,
            ]
          : []),
      ];
      const intro = sets.length ? `set ${sets.join(', ')}, then ` : '';
      if (!go) {
        console.log(
          `${app}: DRY RUN would ${intro}attach ${p.version} (${p.build}) and submit for review`,
        );
        continue;
      }
      console.log(`${app}: submitted ${p.version} (${p.build}), state ${await submit(p)}`);
    } catch (err) {
      console.log(`${app}: FAIL ${err instanceof Error ? err.message : String(err)}`);
      failed += 1;
    }
  }
  return failed ? 1 : 0;
}

process.exitCode = await main(process.argv.slice(2));
