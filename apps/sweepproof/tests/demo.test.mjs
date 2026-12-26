import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEMO_SITE_ID, DEMO_VISIT_ID, demoCollections } from '../src/demoData.ts';
import { demoRoute } from '../src/demoRoute.ts';
import { dateKey, makeBackup, parseBackup, visitStatus } from '../src/domain/index.ts';
import { recentIssues } from '../src/domain/openIssues.ts';
import { recentDays as strip } from '../src/domain/recentDays.ts';
import { at } from './helpers.mjs';

const MOMENTS = [at(2026, 12, 26, 20, 15), at(2027, 1, 4, 0, 5), at(2026, 3, 29, 12, 0), at(2026, 7, 1, 23, 59)];

test('demo records pass a backup round trip on several days and times', () => {
  for (const now of MOMENTS) {
    const data = demoCollections(now);
    const back = parseBackup(JSON.stringify(makeBackup(data, new Date(now))));
    assert.equal(back.sites.length, 4);
    assert.deepEqual(back.visits, data.visits);
  }
});

test('demo has a visit in progress today, a missed day and open issues', () => {
  for (const now of MOMENTS) {
    const data = demoCollections(now);
    const live = data.visits.find((v) => v.id === DEMO_VISIT_ID);
    assert.ok(live);
    assert.equal(live.date, dateKey(now));
    assert.equal(visitStatus(live, now), 'inProgress');
    const site = data.sites.find((s) => s.id === DEMO_SITE_ID);
    const days = strip(site, data.visits, dateKey(now), now, 28);
    assert.ok(days.some((d) => d.state === 'missed'));
    assert.ok(days.some((d) => d.state === 'doneWithIssues'));
    assert.equal(recentIssues(data.sites, data.visits, dateKey(now), 7).length, 2);
  }
});

test('every screenshot path maps to a demo route', () => {
  const shots = JSON.parse(readFileSync(new URL('../store/shots.json', import.meta.url), 'utf8'));
  assert.equal(shots.length, 5);
  for (const s of shots) {
    if (s.path === '/') continue;
    assert.ok(demoRoute(s.path), s.path);
  }
  assert.equal(demoRoute('/nope'), null);
  assert.equal(demoRoute(undefined), null);
});
