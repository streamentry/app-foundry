import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { DARK, LIGHT } from '../src/ui/palette.ts';

const require = createRequire(import.meta.url);
const withAndroidStartColors = require('../plugins/with-android-start-colors.cjs');
const { startColors, startStyle } = withAndroidStartColors;
const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));

const colorOf = (xml, name) => xml.resources.color?.find((c) => c.$.name === name)?._;
const template = () => ({
  resources: {
    style: [
      { $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' }, item: [] },
      {
        $: { name: 'Theme.App.SplashScreen', parent: 'AppTheme' },
        item: [{ $: { name: 'android:windowBackground' }, _: '@drawable/splashscreen_logo' }],
      },
    ],
  },
});

test('the Android start screen has the colour of the app behind it, in light and in dark mode', () => {
  const entry = expo.plugins.find(
    (p) => Array.isArray(p) && p[0].includes('with-android-start-colors'),
  );
  assert.deepEqual(entry[1], { light: LIGHT.canvas, dark: DARK.canvas });
});

test('the start colour replaces the white of the template', () => {
  const white = {
    resources: { color: [{ $: { name: 'splashscreen_background' }, _: '#FFFFFF' }] },
  };
  assert.equal(colorOf(startColors(white, '#EEF3F8'), 'splashscreen_background'), '#EEF3F8');
  assert.equal(
    colorOf(startColors({ resources: {} }, '#0A1119'), 'splashscreen_background'),
    '#0A1119',
  );
});

const COLOR = '@color/splashscreen_background';

test('the start theme and the window behind the app use the start colour, once', () => {
  const [app, start] = startStyle(startStyle(template())).resources.style;
  const values = (theme) => theme.item.map((i) => [i.$.name, i._]);
  assert.deepEqual(values(app), [['android:windowBackground', COLOR]]);
  assert.deepEqual(values(start), [
    ['android:windowBackground', COLOR],
    ['android:windowSplashScreenBackground', COLOR],
  ]);
});

test('the light colour goes to the day files, the dark one to the night files', async () => {
  const config = withAndroidStartColors(
    { name: 'x', slug: 'x' },
    { light: '#EEF3F8', dark: '#0A1119' },
  );
  const run = async (mod, modResults) => {
    const nextMod = (c) => c;
    return (await config.mods.android[mod]({ ...config, modResults, modRequest: { nextMod } }))
      .modResults;
  };
  assert.equal(
    colorOf(await run('colors', { resources: {} }), 'splashscreen_background'),
    '#EEF3F8',
  );
  assert.equal(
    colorOf(await run('colorsNight', { resources: {} }), 'splashscreen_background'),
    '#0A1119',
  );
  const [, start] = (await run('styles', template())).resources.style;
  assert.equal(start.item[0]._, COLOR);
});
