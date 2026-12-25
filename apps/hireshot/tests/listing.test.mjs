import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { labelProblems } from '../../../scripts/check-ui-copy.mjs';
import { BOX_FAULTS } from '../src/core/box.ts';
import { FAULT_WORDS, SUM_WORDS } from '../src/core/words.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const sources = ['app', 'src'].flatMap((part) =>
  readdirSync(`${root}${part}`, { recursive: true })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => ({
      name: `${part}/${name}`,
      text: readFileSync(`${root}${part}/${name}`, 'utf8'),
    })),
);
const expo = JSON.parse(readFileSync(`${root}app.json`, 'utf8')).expo;

function listing() {
  const names = { ASC_REVIEW_FIRST_NAME: 'A', ASC_REVIEW_LAST_NAME: 'B', ASC_REVIEW_PHONE: '1' };
  Object.assign(process.env, names);
  return createRequire(import.meta.url)('../store.config.js').apple;
}

test('the listing fits the store and releases itself', () => {
  const { info, release } = listing();
  const { title, subtitle, keywords, promoText, description } = info['en-US'];
  assert.ok(title.length <= 30 && subtitle.length <= 30, `${title.length} ${subtitle.length}`);
  assert.ok(keywords.join(',').length <= 100);
  assert.ok(promoText.length <= 170 && description.length <= 4000);
  assert.equal(release.automaticRelease, true);
  assert.match(description, /anonymous usage statistics/);
});

/** A no to something is allowed ("not independently verified"); a promise of it is not. */
const PROMISES =
  /\bproof\b|\bprove[sn]?\b|\bevidence\b|\bcertif|\bguarantee|court|\bdispute|tamper|\blegal(?!ly)|protects? you/i;
test('nothing the user can read promises proof', () => {
  const site = [
    'content/apps/hireshot.json',
    'pages/hireshot/index.astro',
    'pages/hireshot/support.astro',
  ].map((path) => [
    path,
    readFileSync(new URL(`../../../site/src/${path}`, import.meta.url), 'utf8'),
  ]);
  const { info } = listing();
  const store = Object.values(info['en-US']).flat().join(' ');
  for (const [name, text] of [['listing', store], ...site, ...sources.map((s) => [s.name, s.text])])
    assert.doesNotMatch(text, PROMISES, name);
});

test('labels stay within three words and every message is a short sentence', () => {
  assert.deepEqual(
    sources.flatMap(({ name, text }) => labelProblems(text, name)),
    [],
  );
  for (const words of [FAULT_WORDS, SUM_WORDS, BOX_FAULTS].flatMap((w) => Object.values(w))) {
    assert.match(words, /^[A-Z].*\.$/s);
    assert.ok(words.length <= 90, words);
  }
});

test('no source has an any, a log line or a network call', () => {
  for (const { name, text } of sources)
    assert.doesNotMatch(text, /: any\b|as any\b|<any>|console\.|\bfetch\(|XMLHttpRequest/, name);
});

test('only constant names are counted, never content', () => {
  const calls = sources.flatMap(({ text }) =>
    [...text.matchAll(/track\(([^;]*?)\);/g)].map((m) => m[1]),
  );
  assert.ok(calls.length >= 10);
  for (const call of calls)
    assert.match(
      call,
      /^'feature_used', \{\s*feature: ((side === 'out'|granted) \? )?'[a-z_]+'( : '[a-z_]+')?,?\s*\}$/,
      call,
    );
});

test('the camera is the only thing asked for besides notifications, and says why', () => {
  assert.match(expo.ios.infoPlist.NSCameraUsageDescription, /pictures of the equipment/);
  assert.deepEqual(expo.android.permissions, [
    'android.permission.CAMERA',
    'android.permission.POST_NOTIFICATIONS',
  ]);
  assert.ok(expo.android.blockedPermissions.includes('android.permission.RECORD_AUDIO'));
  const camera = expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-camera')[1];
  assert.equal(camera.microphonePermission, false);
  assert.equal(camera.cameraPermission, expo.ios.infoPlist.NSCameraUsageDescription);
  assert.equal(expo.ios.bundleIdentifier, 'app.runlumi.tiniapps.hireshot');
  assert.equal(expo.android.package, expo.ios.bundleIdentifier);
});

test('the pages the app links to exist', () => {
  for (const page of ['index', 'privacy', 'support'])
    assert.ok(
      existsSync(new URL(`../../../site/src/pages/hireshot/${page}.astro`, import.meta.url)),
      page,
    );
});
