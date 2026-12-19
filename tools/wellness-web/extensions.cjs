/* global chrome -- the browser-extension API, evaluated in the extension worker. */
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS Node script, run directly with node. */
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  for (const name of ['EyeRest', 'StandFlow']) {
    const folder = __dirname + '/out/' + name;
    const b = await chromium.launchPersistentContext('', {
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      ignoreDefaultArgs: ['--disable-extensions'],
      headless: true,
      args: ['--disable-extensions-except=' + folder, '--load-extension=' + folder, '--no-sandbox'],
    });
    try {
      b.setDefaultTimeout(5000);
      const w = b.serviceWorkers()[0] || (await b.waitForEvent('serviceworker', { timeout: 6000 }));
      const page = await b.newPage();
      page.on('pageerror', (e) => console.log(e.message));
      await page.goto(w.url().replace('worker.js', 'index.html'));
      const click = (label) => page.getByText(label, { exact: true }).click();
      await click('Settings');
      await click('Reminders off');
      await click('Back');
      await click(name === 'EyeRest' ? 'Start focus' : 'Sitting');
      await page.waitForTimeout(300);
      const alarms = () => w.evaluate(() => chrome.alarms.getAll());
      assert.equal((await alarms()).length, 1);
      await click(name === 'EyeRest' ? 'Stop' : 'Finish');
      await page.waitForTimeout(300);
      assert.equal((await alarms()).length, 0);
      await click(name === 'EyeRest' ? 'Start focus' : 'Standing');
      await page.waitForTimeout(300);
      await page.close();
      assert.equal((await alarms()).length, 1);
      console.log(name, 'worker pass');
    } finally {
      await b.close();
    }
  }
})();
