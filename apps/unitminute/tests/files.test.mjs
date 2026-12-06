import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, fullData, loggedSession, tiedSession } from './fixtures.mjs';

test('csv cells guard against formula injection and quote special characters', () => {
  assert.equal(d.csvCell('=1+1'), "'=1+1");
  assert.equal(d.csvCell('+1'), "'+1");
  assert.equal(d.csvCell('-1'), "'-1");
  assert.equal(d.csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(d.csvCell('\tx'), "'\tx");
  assert.equal(d.csvCell('\rx'), "\"'\rx\"");
  assert.equal(d.csvCell('plain'), 'plain');
  assert.equal(d.csvCell('a,b'), '"a,b"');
  assert.equal(d.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(d.csvCell('line\nbreak'), '"line\nbreak"');
});

test('csv export has sessions, service lines and claims with plain amounts', () => {
  const data = fullData();
  const evil = { ...data.claims[0], payer: '=HYPERLINK("x")' };
  const csv = d.toCSV({ sessions: data.sessions, claims: [evil, data.claims[1]], today: TODAY });
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], d.CSV_HEADER.join(','));
  assert.ok(rows.some((r) => r.startsWith('Session,S-0001,2026-12-05,JD-04,Logged,,,44,3,')));
  assert.ok(rows.some((r) => r.startsWith('Service,S-0001,2026-12-05,JD-04,,97110,yes,33,2')));
  assert.ok(rows.some((r) => r.startsWith('Service,S-0001,2026-12-05,JD-04,,97530,yes,11,1')));
  assert.ok(rows.some((r) => r.startsWith('Session,S-0003,2026-12-05,JD-04,Finished') && r.includes('S-0001,Wrong code')));
  assert.ok(rows.some((r) => r.includes(`"'=HYPERLINK(""x"")"`) && r.includes(',125.50,')));
  assert.ok(rows.some((r) => r.includes('Denied') && r.includes('2026-12-20,15,Missing modifier')));
  assert.ok(csv.endsWith('\r\n'));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const back = d.parseBackup(JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z'))));
  assert.equal(back.format, 'unitminute-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(back.sessions, data.sessions);
  assert.deepEqual(back.claims, data.claims);
  assert.deepEqual(back.labels, data.labels);
  assert.deepEqual(back.counters, data.counters);
  assert.deepEqual(back.settings, data.settings);
});

const backupOf = (mutate) => {
  const copy = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  mutate(copy);
  return JSON.stringify(copy);
};

test('restore rejects malformed, foreign and oversized files', () => {
  assert.throws(() => d.parseBackup('not json'), /not a UnitMinute backup/);
  assert.throws(() => d.parseBackup('[]'), RangeError);
  assert.throws(() => d.parseBackup('null'), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.format = 'cabquote-backup'; })), /not a UnitMinute backup/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.sessions; })), /incomplete/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.settings; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[0].status = 'archived'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[0].segments[0].minutes = 'many'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[0].segments[0].minutes = -4; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.claims[0].amountMinor = 0; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.claims[0].status = 'approved'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.settings.currency = 'DOLLARS'; })), RangeError);
});

test('restore rejects broken whole-collection rules', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[1].id = b.sessions[0].id; })), /duplicate session ids/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[1].number = b.sessions[0].number; })), /duplicate session numbers/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.counters.nextSession = 3; })), /reuse a number/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.claims[1].id = b.claims[0].id; })), /duplicate claim ids/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.labels.push({ ...b.labels[0], id: 'l9' }); })), /duplicate service codes/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[1].amendedFromId = 'missing'; })), /original/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[0].status = 'finished'; })), /original/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[1].segments[0].id = b.sessions[0].segments[0].id; })), /duplicate segment ids/);
});

test('restore rejects more than one session in progress and open segments in a stopped session', () => {
  const live = (id, number, segId) => ({
    ...JSON.parse(JSON.stringify(loggedSession())), id, number, status: 'running', amendedFromId: null, amendReason: '',
    segments: [{ id: segId, code: 'A', timed: true, startedAt: '2026-12-05T10:00:00.000Z', stoppedAt: null, minutes: 0, overrun: false }],
  });
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions = [live('x1', 10, 'sa'), live('x2', 11, 'sb')]; b.counters.nextSession = 20; })), /more than one session/);
  assert.doesNotThrow(() => d.parseBackup(backupOf((b) => { b.sessions = [live('x1', 10, 'sa')]; b.counters.nextSession = 20; })));
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[0].segments[0].stoppedAt = null; b.sessions[0].segments[0].minutes = 0; })), /still running/);
});

test('restore rejects too many records', () => {
  const big = backupOf((b) => { b.labels = Array.from({ length: 41 }, (_, i) => ({ id: `l${i}`, code: `C${i}`, timed: true })); });
  assert.throws(() => d.parseBackup(big), /too many service labels/);
});

test('the day sheet escapes text and names the rule source', () => {
  const s = { ...loggedSession(), clientCode: '<b>JD</b>' };
  const html = d.dayHtml(TODAY, [s]);
  assert.ok(html.includes('&lt;b&gt;JD&lt;/b&gt;'));
  assert.ok(!html.includes('<b>JD</b>'));
  assert.ok(html.includes('Pub. 100-04'));
  assert.ok(html.includes('Not billing advice'));
  assert.ok(html.includes('floor((44 + 7) / 15) = 3'));
  assert.ok(d.dayHtml(TODAY, []).includes('No sessions on this date.'));
  assert.equal(d.esc(`a&b<c>"d"'e'`), 'a&amp;b&lt;c&gt;&quot;d&quot;&#39;e&#39;');
});

test('restore rejects an amended copy numbered before its original, and keeps counters ahead of every number', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.sessions[1].number = 0.5; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => {
    const [a, c] = b.sessions;
    a.number = 4;
    c.number = 3;
    b.counters.nextSession = 9;
  })), /original/);
  const ok = d.parseBackup(backupOf((b) => { b.counters.nextSession = 4; }));
  assert.equal(ok.counters.nextSession, 4);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.counters.nextSession = 0; })), RangeError);
});

test('a deleted session leaves its number behind: counters only move forward', () => {
  let counters = { nextSession: 1 };
  const numbers = [];
  for (let i = 0; i < 3; i += 1) {
    const taken = d.takeSessionNumber(counters);
    numbers.push(taken.number);
    counters = taken.counters;
  }
  // the second session is discarded; the counter stays where it is
  assert.deepEqual(numbers, [1, 2, 3]);
  assert.equal(d.takeSessionNumber(counters).number, 4);
  assert.deepEqual(d.mergeCounters(counters, { nextSession: 2 }), { nextSession: 4 });
});

test('csv keeps negative numbers in numeric columns numeric but still guards free text', () => {
  assert.equal(d.csvCell('-3', true), '-3');
  assert.equal(d.csvCell('-3'), "'-3");
  assert.equal(d.csvCell('-3x', true), "'-3x");
  const data = fullData();
  const overdue = { ...data.claims[1], appealBy: '2026-12-02' };
  const csv = d.toCSV({ sessions: data.sessions, claims: [overdue], today: TODAY });
  const row = csv.trim().split('\r\n').find((r) => r.startsWith('Claim'));
  assert.ok(row.includes(',2026-12-02,-3,'));
  assert.ok(!row.includes("'-3"));
});

const withSessions = (edit) => {
  const data = JSON.parse(JSON.stringify(fullData()));
  edit(data);
  return data;
};

test('restore rejects sessions the app could not have produced', () => {
  const logged = (data) => data.sessions[0];
  assert.doesNotThrow(() => d.assertIntegrity(fullData()));
  assert.throws(() => d.assertIntegrity(withSessions((x) => { logged(x).segments[0].overrun = true; })), /cannot be restored/);
  assert.throws(() => d.assertIntegrity(withSessions((x) => { logged(x).segments = []; })), /no segments/);
  assert.throws(() => d.assertIntegrity(withSessions((x) => { logged(x).tiePicks = ['97110']; })), /tie choice/);
  assert.throws(() => d.assertIntegrity(withSessions((x) => {
    const t = tiedSession();
    x.sessions.push({ ...JSON.parse(JSON.stringify(t)), status: 'logged', number: 4, id: 's4' });
  })), /cannot be restored/);
  assert.throws(() => d.assertIntegrity(withSessions((x) => {
    const t = JSON.parse(JSON.stringify(tiedSession()));
    x.sessions.push({ ...t, number: 4, id: 's4', tiePicks: ['A', 'Z'] });
  })), /tie choice/);
  assert.doesNotThrow(() => d.assertIntegrity(withSessions((x) => {
    const t = JSON.parse(JSON.stringify(tiedSession()));
    x.sessions.push({ ...t, number: 4, id: 's4', tiePicks: ['A', 'B'] });
  })));
  assert.throws(() => d.assertIntegrity(withSessions((x) => {
    const copy = JSON.parse(JSON.stringify(x.sessions[1]));
    x.sessions.push({ ...copy, id: 's9', number: 4, segments: copy.segments.map((g) => ({ ...g, id: `${g.id}-b` })) });
  })), /duplicate amendments/);
});
