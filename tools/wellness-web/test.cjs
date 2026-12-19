/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS Node script, run directly with node. */
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const engine = (await import('@sparticuz/chromium')).default;
  const b = await chromium.launch({
    args: engine.args,
    executablePath: await engine.executablePath(),
  });
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, offline: true });
    page.setDefaultTimeout(3000);
    let errors = [];
    page.on('pageerror', (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await page.clock.install();
    const click = (text) => page.getByText(text, { exact: true }).click();
    const see = (text) => page.getByText(text, { exact: true }).waitFor();
    for (const name of ['EyeRest', 'ChairFlow', 'StandFlow', 'NeckEase']) {
      await page.goto('file://' + __dirname + '/out/' + name + '.html');
      await see('Settings');
      await page.screenshot({ path: __dirname + '/out/' + name + '.png' });
      await click('Settings');
      await click('Reminders off');
      await click('Reminders on');
      await click('Back');
      switch (name) {
        case 'EyeRest':
          await click('Start focus');
          await click('Pause');
          await page.reload();
          await click('Resume');
          await page.clock.fastForward(1201000);
          await click('In 2 minutes');
          await click('Rest now');
          await page.clock.fastForward(21000);
          await click('Done · restart');
          await see('Breaks today · 1');
          await click('Stop');
          break;
        case 'ChairFlow':
          await click('1');
          await click('Begin');
          await click('Both sides done');
          await page.reload();
          await see('Ankle stretch');
          await click('Skip move');
          await click('One done');
          await see('Completed · 2 repetitions');
          await click('Save session');
          break;
        case 'StandFlow':
          await click('Sitting');
          await page.clock.fastForward(121000);
          await click('Pause for meeting');
          await page.reload();
          await click('Resume sitting');
          await click('Switch to Stand');
          await page.clock.fastForward(910000);
          await see('Ready to switch?');
          await click('Finish');
          await see('15');
          break;
        case 'NeckEase':
          await click('Begin');
          await click('Ready · hold');
          await click('Release early');
          await click('Skip and relax');
          await see('Turn right');
          for (let i = 0; i < 2; i++) {
            await click('Ready · hold');
            await page.clock.fastForward(6000);
            await click('Centred · continue');
          }
          await see('Completed · 2 holds');
          await click('Save session');
          break;
      }
      await page.reload();
      if (['ChairFlow', 'NeckEase'].includes(name)) await see('Saved sessions · 1');
      await click('Settings');
      const download = page.waitForEvent('download');
      await click('Export JSON');
      assert.match((await download).suggestedFilename(), /json$/);
      await click('Clear history');
      await click('Cancel');
      await click('Clear history');
      await click('Confirm clear history');
      await click('Back');
      await page.setViewportSize({ width: 320, height: 568 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 320));
      await page.setViewportSize({ width: 390, height: 844 });
      console.log(name, 'pass');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
