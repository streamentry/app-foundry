import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nobleCipher } from '../src/cipher.ts';
import { Telemetry } from '../src/client.ts';
import { MAX_EVENTS } from '../src/queue.ts';
import {
  UUID_V4,
  baseOptions,
  decryptEnvelope,
  fakeFetch,
  memoryStorage,
  response,
} from './helpers.mjs';

const PREFIX = 'telemetry:v1:app.example.tiny:production:';
const make = (over = {}) => {
  const ctx = baseOptions(nobleCipher, over);
  const client = new Telemetry(ctx.options);
  return { ...ctx, client };
};
const inner = (call) => decryptEnvelope(call.body);
const names = (call) => inner(call).events.map((e) => e.name);
const DAY = 86400000;

test('disabled by default: nothing is stored, queued or sent, and stale data is wiped', async () => {
  const storage = memoryStorage({
    [PREFIX + 'queue']: '[{"x":1}]',
    [PREFIX + 'install']: '22222222-2222-4222-8222-222222222222',
  });
  const { client, fetch } = make({ storage, options: { enabled: false } });
  client.foreground();
  client.track('export_used');
  client.background();
  await client.flush();
  assert.equal(client.enabled, false);
  assert.equal(fetch.calls.length, 0);
  assert.equal(storage.map.size, 0, 'queue and install id removed, nothing written');
});

test('omitting the enabled option is the same as disabled', async () => {
  const { storage, fetch, options } = baseOptions(nobleCipher);
  delete options.enabled;
  const client = new Telemetry(options);
  client.foreground();
  await client.flush();
  assert.equal(client.enabled, false);
  assert.equal(fetch.calls.length, 0);
  assert.equal(storage.map.size, 0);
});

test('first launch creates a random install id once, then first_open and session_start in order', async () => {
  const { client, fetch, storage } = make();
  client.foreground();
  const install = storage.get(PREFIX + 'install');
  assert.match(install, UUID_V4);
  await client.flush();
  assert.equal(fetch.calls.length, 1);
  const body = inner(fetch.calls[0]);
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start']);
  const [open, start] = body.events;
  assert.equal(open.install_id, install);
  assert.equal(start.install_id, install);
  assert.match(open.id, UUID_V4);
  assert.notEqual(open.id, start.id);
  assert.match(start.session_id, UUID_V4);
  assert.equal(open.session_id, start.session_id);
  assert.equal(typeof start.occurred_at, 'number');
});

test('a relaunch keeps the install id and does not repeat first_open', async () => {
  const first = make();
  first.client.foreground();
  await first.client.flush();
  const install = first.storage.get(PREFIX + 'install');
  const { client, fetch } = make({ storage: first.storage, clock: first.clock });
  client.foreground();
  await client.flush();
  assert.equal(first.storage.get(PREFIX + 'install'), install);
  assert.deepEqual(names(fetch.calls[0]), ['session_start']);
});

test('the wire body is an encrypted envelope with the contract fields and no extras', async () => {
  const { client, fetch } = make();
  client.foreground();
  await client.flush();
  const call = fetch.calls[0];
  assert.equal(call.url, 'https://telemetry.example.test/v1/ingest');
  assert.equal(call.init.method, 'POST');
  assert.equal(call.init.headers['content-type'], 'application/json');
  assert.equal(call.init.credentials, 'omit');
  assert.deepEqual(Object.keys(call.body).sort(), ['ciphertext', 'kid', 'nonce', 'v']);
  assert.equal(call.body.v, 1);
  assert.equal(call.body.kid, 'v1');
  assert.ok(
    !call.init.body.includes('app.example.tiny'),
    'payload is not readable in transit body',
  );
  const plain = inner(call);
  assert.equal(plain.app, 'app.example.tiny');
  assert.equal(plain.environment, 'production');
  assert.equal(plain.platform, 'ios');
  assert.equal(plain.version, '1.2.3');
  assert.equal(plain.os, '18.1');
  assert.equal(plain.device, 'phone');
  assert.equal(plain.locale, 'en-US');
});

test('payload carries no identifiers other than the random install, session and event ids', async () => {
  const { client, fetch } = make();
  client.foreground();
  client.track('export_used', { feature: 'csv' });
  await client.flush();
  const text = JSON.stringify(inner(fetch.calls[0]));
  for (const forbidden of [
    'idfa',
    'idfv',
    'advertis',
    'android_id',
    'serial',
    'imei',
    'mac_address',
    'email',
    'ip',
  ]) {
    assert.ok(!text.toLowerCase().includes('"' + forbidden), forbidden);
  }
  const keys = new Set();
  for (const e of inner(fetch.calls[0]).events) Object.keys(e).forEach((k) => keys.add(k));
  assert.deepEqual([...keys].sort(), [
    'id',
    'install_id',
    'metadata',
    'name',
    'occurred_at',
    'props',
    'session_id',
  ]);
});

test('background sends session_end with a duration and the next foreground starts a new session', async () => {
  const { client, fetch, clock } = make();
  client.foreground();
  clock.advance(90_400);
  client.background();
  await client.flush();
  const events = inner(fetch.calls[0]).events;
  const end = events.find((e) => e.name === 'session_end');
  assert.deepEqual(end.props, { duration_seconds: 90 });
  const firstSession = events[1].session_id;
  assert.equal(end.session_id, firstSession);
  clock.advance(1000);
  client.foreground();
  await client.flush();
  const second = inner(fetch.calls[1]).events.find((e) => e.name === 'session_start');
  assert.notEqual(second.session_id, firstSession);
});

test('repeated foreground calls do not open overlapping sessions', async () => {
  const { client, fetch } = make();
  client.foreground();
  client.foreground();
  client.background();
  client.background();
  await client.flush();
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start', 'session_end']);
});

test('heartbeat emits active_day once when the UTC day changes while active', async () => {
  const { client, fetch, clock } = make({ clock: undefined });
  clock.set(Date.UTC(2026, 11, 14, 23, 59, 0));
  client.foreground();
  client.heartbeat();
  clock.set(Date.UTC(2026, 11, 15, 0, 0, 5));
  client.heartbeat();
  client.heartbeat();
  await client.flush();
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start', 'active_day']);
});

test('heartbeat does nothing when backgrounded or disabled', async () => {
  const { client, fetch, clock } = make();
  client.foreground();
  client.background();
  clock.advance(2 * DAY);
  client.heartbeat();
  await client.flush();
  assert.ok(!names(fetch.calls[0]).includes('active_day'));
});

test('track is allowlisted: unknown names and non-allowlisted props never reach the wire', async () => {
  const { client, fetch } = make();
  client.foreground();
  client.track('export_used', { feature: 'csv', note: 'Dear diary', amount_minor: 4200 });
  client.track('delete_record');
  client.track('bad name');
  client.track('purchase_completed', { transaction_id: 'x' });
  await client.flush();
  const events = inner(fetch.calls[0]).events;
  const used = events.filter((e) => e.name === 'export_used');
  assert.equal(used.length, 1);
  assert.deepEqual(used[0].props, { feature: 'csv' });
  assert.ok(
    !events.some((e) => ['delete_record', 'bad name', 'purchase_completed'].includes(e.name)),
  );
});

test('track returns immediately, never throws and never waits on the network', () => {
  const never = fakeFetch(() => new Promise(() => {}));
  const { client } = make({ fetch: never });
  client.foreground();
  const started = performance.now();
  const result = client.track('export_used');
  assert.equal(result, undefined);
  assert.ok(performance.now() - started < 50);
  const flushing = client.flush();
  assert.ok(flushing instanceof Promise);
});

test('network and server failures are swallowed and retried later with the same event ids', async () => {
  let mode = 'fail';
  const fetch = fakeFetch(() => {
    if (mode === 'fail') throw new Error('offline');
    return response(202);
  });
  const { client, clock, scheduler } = make({ fetch });
  client.foreground();
  await client.flush();
  const firstIds = inner(fetch.calls[0]).events.map((e) => e.id);
  assert.equal(fetch.calls.length, 1);
  await client.flush();
  assert.equal(fetch.calls.length, 1, 'backoff blocks an immediate retry');
  mode = 'ok';
  clock.advance(3_700_000);
  await client.flush();
  assert.equal(fetch.calls.length, 2);
  assert.deepEqual(
    inner(fetch.calls[1]).events.map((e) => e.id),
    firstIds,
  );
  assert.ok([...scheduler.timers.values()].every((t) => typeof t.ms === 'number'));
});

test('503 and 401 keep the events and back off', async () => {
  for (const status of [503, 401, 500]) {
    const fetch = fakeFetch(() => response(status));
    const { client, storage, clock } = make({ fetch });
    client.foreground();
    await client.flush();
    assert.ok(storage.get(PREFIX + 'queue').includes('session_start'), String(status));
    clock.advance(1000);
    await client.flush();
    assert.equal(fetch.calls.length, 1, 'still backing off after ' + status);
  }
});

test('429 honours Retry-After and keeps the events', async () => {
  let n = 0;
  const fetch = fakeFetch(() =>
    ++n === 1 ? response(429, { headers: { 'retry-after': '120' } }) : response(202),
  );
  const { client, clock, scheduler } = make({ fetch });
  client.foreground();
  await client.flush();
  assert.equal(fetch.calls.length, 1);
  clock.advance(60_000);
  await client.flush();
  assert.equal(fetch.calls.length, 1, 'still inside Retry-After');
  scheduler.fireAll();
  assert.equal(fetch.calls.length, 1, 'a timer firing early does not bypass Retry-After');
  assert.ok(
    scheduler.delays().some((ms) => ms >= 60_000),
    'the next flush is scheduled after the remaining wait',
  );
  clock.advance(61_000);
  await client.flush();
  assert.equal(fetch.calls.length, 2);
});

test('Retry-After is capped at 24 hours and defaults to 60 seconds when absent or invalid', async () => {
  const huge = fakeFetch(() => response(429, { headers: { 'retry-after': '99999999' } }));
  const a = make({ fetch: huge });
  a.client.foreground();
  await a.client.flush();
  a.clock.advance(DAY + 1000);
  await a.client.flush();
  assert.equal(huge.calls.length, 2);

  const bad = fakeFetch(() => response(429, { headers: { 'retry-after': 'soon' } }));
  const b = make({ fetch: bad });
  b.client.foreground();
  await b.client.flush();
  b.clock.advance(30_000);
  await b.client.flush();
  assert.equal(bad.calls.length, 1);
  b.clock.advance(31_000);
  await b.client.flush();
  assert.equal(bad.calls.length, 2);
});

test('retry timers carry jitter so devices do not synchronise', () => {
  const delays = new Set();
  for (let i = 0; i < 12; i++) {
    const { client, scheduler } = make();
    client.foreground();
    client.track('export_used');
    scheduler.delays().forEach((ms) => delays.add(ms));
  }
  assert.ok(delays.size > 1, 'scheduled flush delays vary');
  assert.ok([...delays].every((ms) => ms >= 1000 && ms <= 5100));
});

test('400, 413 and 415 are permanent: the batch is dropped, not retried forever', async () => {
  for (const status of [400, 413, 415]) {
    const fetch = fakeFetch(() => response(status));
    const { client, storage } = make({ fetch });
    client.foreground();
    await client.flush();
    assert.ok(!storage.get(PREFIX + 'queue').includes('session_start'), String(status));
  }
});

test('a 202 removes only the sent events and sends the rest next', async () => {
  const { client, fetch, storage } = make();
  client.foreground();
  for (let i = 0; i < 40; i++) client.track('export_used', { step: i });
  await client.flush();
  assert.equal(inner(fetch.calls[0]).events.length, 25, 'batches hold at most 25 events');
  assert.equal(JSON.parse(storage.get(PREFIX + 'queue')).length, 17);
  await client.flush();
  assert.equal(inner(fetch.calls[1]).events.length, 17);
  assert.equal(JSON.parse(storage.get(PREFIX + 'queue')).length, 0);
});

test('batches stay under the 16 KiB cleartext limit', async () => {
  const { client, fetch } = make({
    options: {
      version: 'v'.repeat(64),
      os: 'o'.repeat(64),
      device: 'd'.repeat(64),
      build: 'b'.repeat(64),
    },
  });
  client.foreground();
  for (let i = 0; i < 60; i++)
    client.track('export_used', {
      feature: 'f'.repeat(64),
      source: 's'.repeat(64),
      result: 'r'.repeat(64),
    });
  await client.flush();
  const clearBytes = Buffer.from(fetch.calls[0].body.ciphertext, 'base64url').length - 16;
  assert.ok(clearBytes <= 16384, String(clearBytes));
  const sent = inner(fetch.calls[0]).events.length;
  assert.ok(sent >= 1 && sent < 25, 'batch was shrunk to fit: ' + sent);
});

test('events older than seven days are pruned locally before encryption', async () => {
  const { client, fetch, clock } = make();
  client.foreground();
  clock.advance(8 * DAY);
  client.track('export_used');
  await client.flush();
  const sent = inner(fetch.calls[0]).events;
  assert.ok(sent.length >= 1);
  assert.ok(sent.every((e) => e.occurred_at >= clock.now() - 7 * DAY));
});

test('the queue is bounded to 500 events across restarts', () => {
  const { client, storage } = make({
    options: { enabled: true },
    fetch: fakeFetch(() => new Promise(() => {})),
  });
  client.foreground();
  for (let i = 0; i < 700; i++) client.track('export_used', { step: i });
  const stored = JSON.parse(storage.get(PREFIX + 'queue'));
  assert.ok(stored.length <= MAX_EVENTS);
  assert.ok(Buffer.byteLength(storage.get(PREFIX + 'queue')) <= 256 * 1024);
  const reopened = make({ storage, options: { enabled: true } });
  reopened.client.foreground();
  assert.ok(JSON.parse(storage.get(PREFIX + 'queue')).length <= MAX_EVENTS);
});

test('opt-out clears the queue and identity, stops sending and aborts an in-flight request', async () => {
  let release;
  const fetch = fakeFetch(
    () =>
      new Promise((resolve) => {
        release = () => resolve(response(202));
      }),
  );
  const { client, storage } = make({ fetch });
  client.foreground();
  const inFlight = client.flush();
  await new Promise((r) => setImmediate(r));
  assert.equal(fetch.calls.length, 1);
  assert.equal(fetch.calls[0].init.signal.aborted, false);
  client.setEnabled(false);
  assert.equal(fetch.calls[0].init.signal.aborted, true, 'request is cancelled');
  assert.equal(storage.map.size, 0, 'queue and install id are gone');
  release();
  await inFlight;
  client.track('export_used');
  client.foreground();
  await client.flush();
  assert.equal(fetch.calls.length, 1, 'nothing more is sent');
  assert.equal(storage.map.size, 0, 'nothing is written after opt-out');
});

test('opt-in again creates a fresh identity and a new first_open', async () => {
  const { client, fetch, storage } = make();
  client.foreground();
  const firstInstall = storage.get(PREFIX + 'install');
  await client.flush();
  client.setEnabled(false);
  client.setEnabled(true);
  client.foreground();
  await client.flush();
  const secondInstall = storage.get(PREFIX + 'install');
  assert.match(secondInstall, UUID_V4);
  assert.notEqual(secondInstall, firstInstall);
  assert.deepEqual(names(fetch.calls[1]), ['first_open', 'session_start']);
});

test('enabling after construction works when the app is already in the foreground', async () => {
  const { client, fetch } = make({ options: { enabled: false } });
  client.foreground();
  client.setEnabled(true);
  client.foreground();
  await client.flush();
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start']);
});

test('refuses to send over plain http or with a bad key, and never throws', async () => {
  for (const options of [{ endpoint: 'http://telemetry.example.test' }, { key: 'AAAA' }]) {
    const { client, fetch } = make({ options });
    client.foreground();
    await assert.doesNotReject(client.flush());
    assert.equal(fetch.calls.length, 0);
  }
});

test('an invalid app id makes the client inert and writes nothing', async () => {
  for (const app of ['', 'Has Space', undefined]) {
    const { client, fetch, storage } = make({ options: { app } });
    client.foreground();
    client.track('export_used');
    await client.flush();
    assert.equal(client.enabled, false);
    assert.equal(fetch.calls.length, 0);
    assert.equal(storage.map.size, 0);
  }
});

test('app id is lowercased before it is used', async () => {
  const { client, fetch } = make({ options: { app: 'App.Example.TINY' } });
  client.foreground();
  await client.flush();
  assert.equal(inner(fetch.calls[0]).app, 'app.example.tiny');
});

test('a failing storage layer disables telemetry instead of throwing into the app', () => {
  const storage = {
    get: () => null,
    set: () => {
      throw new Error('disk full');
    },
    remove: () => {},
  };
  assert.doesNotThrow(() => {
    const { client } = make({ storage });
    client.foreground();
    client.track('export_used');
    client.background();
  });
});

test('a response that cannot be read still clears an accepted batch', async () => {
  const fetch = fakeFetch(() => ({
    status: 202,
    headers: { get: () => null },
    json: async () => {
      throw new Error('bad json');
    },
  }));
  const { client, storage } = make({ fetch });
  client.foreground();
  await client.flush();
  assert.ok(!storage.get(PREFIX + 'queue').includes('session_start'));
});

test('dispose cancels timers', () => {
  const { client, scheduler } = make();
  client.foreground();
  assert.ok(scheduler.timers.size > 0);
  client.dispose();
  assert.equal(scheduler.timers.size, 0);
});

test('metadata is sanitized to bounded identifiers', async () => {
  const { client, fetch } = make({ options: { device: 'iPhone 15 Pro Max', os: '18.1' } });
  client.foreground();
  await client.flush();
  const plain = inner(fetch.calls[0]);
  assert.equal(plain.device, undefined, 'free-form device names are not sent');
  assert.equal(plain.os, '18.1');
});
