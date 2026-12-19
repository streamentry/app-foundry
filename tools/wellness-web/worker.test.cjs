/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS Node script, run directly with node. */
const test = require('node:test'),
  assert = require('node:assert/strict');
test('desktop worker schedules, alerts and clears without a page', async () => {
  let alarm, notice, receive, ring;
  global.chrome = {
    runtime: {
      getURL: () => 'app',
      getManifest: () => ({ name: 'Test' }),
      onMessage: { addListener: (f) => (receive = f) },
    },
    action: { onClicked: { addListener() {} } },
    alarms: {
      clearAll() {
        alarm = null;
      },
      create(name, args) {
        alarm = { name, ...args };
      },
      onAlarm: { addListener: (f) => (ring = f) },
    },
    notifications: {
      onClicked: { addListener() {} },
      clear() {
        notice = null;
      },
      create(id, args) {
        notice = args;
      },
    },
  };
  require('./worker.js');
  const send = (time) =>
    new Promise((reply) => receive({ time, body: 'Break' }, { url: 'app' }, reply));
  const t = Date.now() + 60000;
  assert.equal(
    receive({ time: t }, { url: 'other' }, () => {}),
    false,
  );
  assert.equal(await send(t), true);
  assert.equal(alarm.when, t);
  ring(alarm);
  assert.equal(notice.message, 'Break');
  await send(0);
  assert.equal(alarm, null);
  assert.equal(notice, null);
});
