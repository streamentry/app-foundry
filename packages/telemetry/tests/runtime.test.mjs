import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nobleCipher } from '../src/cipher.ts';
import { CONSENT_KEY } from '../src/consent.ts';
import { createTelemetryRuntime } from '../src/runtime.ts';
import {
  KEY_B64,
  decryptEnvelope,
  fakeClock,
  fakeFetch,
  fakeScheduler,
  memoryStorage,
  realRandom,
} from './helpers.mjs';

const CONFIG = { endpoint: 'https://telemetry.example.test', key: KEY_B64, kid: 'v1' };
const DAY = 86400000;

function make(over = {}) {
  const clock = over.clock ?? fakeClock();
  const scheduler = fakeScheduler();
  const storage = over.storage ?? memoryStorage();
  const fetch = fakeFetch();
  const runtime = createTelemetryRuntime({
    config: 'config' in over ? over.config : CONFIG,
    app: 'app.example.tiny',
    platform: 'android',
    environment: 'production',
    metadata: { version: '1.0.0', os: '35', device: 'phone', locale: 'en-US' },
    events: ['export_used'],
    storage,
    cipher: nobleCipher,
    random: realRandom(),
    fetch,
    now: clock.now,
    scheduler,
  });
  return { runtime, storage, fetch, clock, scheduler };
}
const names = (call) => decryptEnvelope(call.body).events.map((e) => e.name);
async function sendPending(scheduler) {
  scheduler.fireAll();
  await new Promise((resolve) => setImmediate(resolve));
}
const telemetryKeys = (storage) =>
  [...storage.map.keys()].filter((k) => k.startsWith('telemetry:'));

test('without configuration the runtime is a silent no-op that touches nothing', async () => {
  for (const config of [null, undefined]) {
    const { runtime, storage, fetch, scheduler } = make({ config });
    assert.equal(runtime.available, false);
    assert.equal(runtime.getConsent(), 'unset');
    runtime.setConsent(true);
    runtime.setActive(true);
    runtime.track('export_used');
    runtime.setActive(false);
    assert.equal(runtime.getConsent(), 'unset');
    assert.equal(storage.map.size, 0);
    assert.equal(fetch.calls.length, 0);
    assert.equal(scheduler.timers.size, 0);
  }
});

test('default-on: a configured build collects from first launch with no prompt', async () => {
  // Owner decision 2026-12-19. The switch in Settings is on until the person turns it off.
  const { runtime, storage, fetch, scheduler } = make();
  assert.equal(runtime.available, true);
  assert.equal(runtime.getConsent(), 'unset');
  runtime.setActive(true);
  assert.equal(fetch.calls.length, 0, 'nothing is sent synchronously on launch');
  await sendPending(scheduler);
  assert.equal(fetch.calls.length, 1);
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start']);
  assert.ok(telemetryKeys(storage).length > 0, 'an install id exists');
  assert.equal(storage.get(CONSENT_KEY), null, 'the default is not written as a choice');
});

test('a stored grant is evaluated before the client starts', async () => {
  const storage = memoryStorage({ [CONSENT_KEY]: 'granted' });
  const { runtime, fetch, scheduler } = make({ storage });
  runtime.setActive(true);
  assert.equal(fetch.calls.length, 0, 'nothing is sent synchronously on launch');
  await sendPending(scheduler);
  assert.equal(fetch.calls.length, 1);
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start']);
});

test('a stored off stays off across launches: nothing is stored, timed or sent', async () => {
  const storage = memoryStorage({ [CONSENT_KEY]: 'denied' });
  const { runtime, fetch, scheduler } = make({ storage });
  runtime.setActive(true);
  runtime.track('export_used');
  await sendPending(scheduler);
  runtime.setActive(false);
  assert.equal(fetch.calls.length, 0);
  assert.deepEqual(telemetryKeys(storage), []);
  assert.equal(scheduler.timers.size, 0);
});

test('a storage that cannot be read never collects', async () => {
  const storage = memoryStorage();
  storage.get = () => {
    throw new Error('io');
  };
  const { runtime, fetch, scheduler } = make({ storage });
  runtime.setActive(true);
  await sendPending(scheduler);
  assert.equal(runtime.getConsent(), 'denied');
  assert.equal(fetch.calls.length, 0);
});

test('turning the switch back on while the app is open starts a session immediately', async () => {
  const storage0 = memoryStorage({ [CONSENT_KEY]: 'denied' });
  const { runtime, fetch, storage, scheduler } = make({ storage: storage0 });
  runtime.setActive(true);
  assert.equal(fetch.calls.length, 0);
  runtime.setConsent(true);
  await sendPending(scheduler);
  assert.equal(runtime.getConsent(), 'granted');
  assert.equal(storage.get(CONSENT_KEY), 'granted');
  assert.deepEqual(names(fetch.calls[0]), ['first_open', 'session_start']);
});

test('turning the switch off clears the queue and identity and stops all sending', async () => {
  const { runtime, fetch, storage, scheduler } = make();
  runtime.setActive(true);
  await sendPending(scheduler);
  runtime.track('export_used', { feature: 'csv' });
  runtime.setConsent(false);
  assert.equal(runtime.getConsent(), 'denied');
  assert.equal(storage.get(CONSENT_KEY), 'denied');
  assert.deepEqual(telemetryKeys(storage), [], 'no queue, no install id left behind');
  assert.equal(scheduler.timers.size, 0, 'no timers left behind');
  const before = fetch.calls.length;
  runtime.track('export_used');
  runtime.setActive(false);
  runtime.setActive(true);
  await new Promise((r) => setImmediate(r));
  assert.equal(fetch.calls.length, before);
  assert.deepEqual(telemetryKeys(storage), []);
});

test('app lifecycle drives session start and end', async () => {
  const storage = memoryStorage({ [CONSENT_KEY]: 'granted' });
  const { runtime, fetch, clock } = make({ storage });
  runtime.setActive(true);
  clock.advance(5000);
  runtime.setActive(false);
  await new Promise((r) => setImmediate(r));
  const sent = fetch.calls.flatMap(names);
  assert.ok(sent.includes('session_start'));
  assert.ok(sent.includes('session_end'));
});

test('a UTC midnight timer is armed while active and emits active_day once per rollover', async () => {
  const clock = fakeClock(Date.UTC(2026, 11, 14, 23, 0, 0));
  const storage = memoryStorage({ [CONSENT_KEY]: 'granted' });
  const { runtime, scheduler, fetch } = make({ storage, clock });
  runtime.setActive(true);
  const untilMidnight = DAY - (clock.now() % DAY) + 100;
  assert.ok(
    scheduler.delays().includes(untilMidnight),
    'heartbeat armed for the next UTC midnight',
  );
  clock.set(Date.UTC(2026, 11, 15, 0, 0, 1));
  await sendPending(scheduler);
  await sendPending(scheduler);
  assert.ok(fetch.calls.flatMap(names).includes('active_day'));
  const next = DAY - (clock.now() % DAY) + 100;
  assert.ok(scheduler.delays().includes(next), 'rearmed for the following midnight');
});

test('going to the background cancels the midnight timer', () => {
  const storage = memoryStorage({ [CONSENT_KEY]: 'granted' });
  const { runtime, scheduler, clock } = make({ storage });
  runtime.setActive(true);
  const midnight = DAY - (clock.now() % DAY) + 100;
  assert.ok(scheduler.delays().includes(midnight));
  runtime.setActive(false);
  assert.ok(!scheduler.delays().includes(midnight));
});

test('subscribers hear about consent changes and can unsubscribe', () => {
  const { runtime } = make();
  let calls = 0;
  const stop = runtime.subscribe(() => {
    calls += 1;
  });
  runtime.setConsent(true);
  runtime.setConsent(false);
  stop();
  runtime.setConsent(true);
  assert.equal(calls, 2);
});

test('dispose stops timers and further sending', async () => {
  const storage = memoryStorage({ [CONSENT_KEY]: 'granted' });
  const { runtime, scheduler, fetch } = make({ storage });
  runtime.setActive(true);
  await new Promise((r) => setImmediate(r));
  const before = fetch.calls.length;
  runtime.dispose();
  assert.equal(scheduler.timers.size, 0);
  runtime.track('export_used');
  assert.equal(fetch.calls.length, before);
});
