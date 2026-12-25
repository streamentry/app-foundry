import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inspectHires } from '../src/core/check.ts';
import { demoArt, demoHires } from '../src/core/demo.ts';
import { stageOf } from '../src/core/hire.ts';
import { filesOf, progress } from '../src/core/pairs.ts';
import { NOW } from './support/hires.mjs';

test('the made-up hires are sound, show three stages, and every picture is drawn', () => {
  const hires = demoHires(NOW);
  assert.deepEqual(inspectHires(JSON.parse(JSON.stringify(hires))), hires);
  assert.deepEqual(hires.map(stageOf), ['away', 'away', 'deposit']);
  assert.deepEqual(progress(hires[0]), { total: 8, matched: 5, skipped: 0, left: 3, changed: 1 });
  const listed = readFileSync(new URL('../src/shelf/demo-pictures.ts', import.meta.url), 'utf8');
  for (const file of hires.flatMap(filesOf)) {
    const art = demoArt.get(file);
    assert.ok(existsSync(new URL(`../assets/demo/${art}.jpg`, import.meta.url)), art);
    assert.ok(listed.includes(`'${art}':`), art);
  }
});
