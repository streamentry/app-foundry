import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isAllowedEventName, sanitizeProps } from '../../../packages/telemetry/src/allowlist.ts';
import { APP_EVENTS, FEATURES } from '../src/usage.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const sources = (folder) => readdirSync(join(root, folder), { recursive: true })
  .map((name) => `${folder}/${String(name).replaceAll('\\', '/')}`)
  .filter((path) => /\.tsx?$/.test(path));

/** Where a first visit can be followed: a unit, a reading, a finished round, a log shared, reminders on. */
const SITES = {
  unit_added: ['src/ui/board/QuickSetup.tsx', 'src/ui/useUnitForm.ts'],
  reading_saved: ['src/ui/record/useRecordForm.ts'],
  round_done: ['src/ui/record/RecordUnit.tsx'],
  log_shared: ['app/report.tsx', 'app/settings.tsx'],
  reminders_on: ['src/ui/board/ReminderOffer.tsx', 'app/reminders.tsx'],
};

test('the one event the counts use is registered, so the client does not drop them', () => {
  assert.equal(isAllowedEventName('feature_used', new Set(APP_EVENTS)), true);
  for (const feature of FEATURES) assert.deepEqual(sanitizeProps({ feature }), { feature });
  assert.match(read('app/_layout.tsx'), /<TelemetryProvider events=\{APP_EVENTS\}>/);
});

test('every step of a first visit is counted where it happens', () => {
  assert.deepEqual(Object.keys(SITES).sort(), [...FEATURES].sort());
  for (const [feature, files] of Object.entries(SITES)) {
    for (const file of files) assert.match(read(file), new RegExp(`count\\('${feature}'\\)`), `${file} does not count ${feature}`);
  }
});

test('a count is a constant name, never anything about a kitchen', () => {
  let calls = 0;
  for (const path of [...sources('app'), ...sources('src/ui')]) {
    for (const [, argument] of read(path).matchAll(/\bcount\(([^)]*)\)/g)) {
      assert.match(argument, /^'[a-z_]+'$/, `${path}: count(${argument})`);
      calls += 1;
    }
  }
  assert.ok(calls >= FEATURES.length);
});
