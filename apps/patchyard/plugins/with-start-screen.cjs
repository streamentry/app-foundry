/* eslint-disable @typescript-eslint/no-require-imports -- Expo loads config plugins with require() (CommonJS). */
/**
 * The launch screen, light and dark, without another package. iOS shows the splash image on the app's ground color.
 * Android 12 and later draws the launcher icon on that color by itself; older versions show the color alone.
 */
const fs = require('node:fs');
const path = require('node:path');
const {
  AndroidConfig,
  IOSConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
  withDangerousMod,
} = require('expo/config-plugins');

const COLOR = 'splashscreen_background';
const IOS_COLOR = 'PatchyardStart';
/** The image name Expo's own launch storyboard already asks for. */
const IOS_IMAGE = 'SplashScreen';
const SYSTEM_BACKGROUND = '<color key="backgroundColor" systemColor="systemBackgroundColor"/>';

const parts = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3));

function colorSet(light, dark) {
  const color = (hex) => {
    const [red, green, blue] = parts(hex);
    return { 'color-space': 'srgb', components: { red, green, blue, alpha: '1.000' } };
  };
  return {
    colors: [
      { idiom: 'universal', color: color(light) },
      {
        idiom: 'universal',
        appearances: [{ appearance: 'luminosity', value: 'dark' }],
        color: color(dark),
      },
    ],
    info: { version: 1, author: 'expo' },
  };
}

/** Points the launch storyboard at the named color. Fails loudly if Expo changes its template. */
function paintStoryboard(xml, light) {
  if (xml.includes(`name="${IOS_COLOR}"`)) return xml;
  if (
    !xml.includes(SYSTEM_BACKGROUND) ||
    !xml.includes('<resources>') ||
    !xml.includes(`image="${IOS_IMAGE}"`)
  ) {
    throw new Error('with-start-screen: the launch storyboard is not the one this plugin knows.');
  }
  const [red, green, blue] = parts(light);
  return xml
    .replace(SYSTEM_BACKGROUND, `<color key="backgroundColor" name="${IOS_COLOR}"/>`)
    .replace(
      '<resources>',
      `<resources>\n        <namedColor name="${IOS_COLOR}"><color red="${red}" green="${green}" blue="${blue}" alpha="1" colorSpace="custom" customColorSpace="sRGB"/></namedColor>`,
    );
}

function withIosStart(config, { image, light, dark }) {
  return withDangerousMod(config, [
    'ios',
    async (c) => {
      const { projectRoot, platformProjectRoot } = c.modRequest;
      const app = path.join(platformProjectRoot, IOSConfig.XcodeUtils.getProjectName(projectRoot));
      const write = (folder, contents) => {
        const dir = path.join(app, 'Images.xcassets', folder);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'Contents.json'), `${JSON.stringify(contents, null, 2)}\n`);
        return dir;
      };
      write(`${IOS_COLOR}.colorset`, colorSet(light, dark));
      // 512 px at 3x is about 170 pt.
      const dir = write(`${IOS_IMAGE}.imageset`, {
        images: [{ idiom: 'universal', filename: 'splash.png', scale: '3x' }],
        info: { version: 1, author: 'expo' },
      });
      fs.copyFileSync(path.resolve(projectRoot, image), path.join(dir, 'splash.png'));
      const board = path.join(app, 'SplashScreen.storyboard');
      fs.writeFileSync(board, paintStoryboard(fs.readFileSync(board, 'utf8'), light));
      return c;
    },
  ]);
}

const setColor = (hex) => (c) => ({
  ...c,
  modResults: AndroidConfig.Colors.assignColorValue(c.modResults, { name: COLOR, value: hex }),
});
const START = { name: 'Theme.App.SplashScreen', parent: 'AppTheme' };
const APP = { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' };

function withAndroidStart(config, { light, dark }) {
  const colored = withAndroidColorsNight(
    withAndroidColors(config, setColor(light)),
    setColor(dark),
  );
  return withAndroidStyles(colored, (c) => ({
    ...c,
    modResults: [
      [START, 'android:windowBackground'],
      [START, 'android:windowSplashScreenBackground'],
      [APP, 'android:windowBackground'],
    ].reduce(
      (xml, [parent, name]) =>
        AndroidConfig.Styles.assignStylesValue(xml, {
          add: true,
          parent,
          name,
          value: `@color/${COLOR}`,
        }),
      c.modResults,
    ),
  }));
}

module.exports = (config, options) => withAndroidStart(withIosStart(config, options), options);
module.exports.paintStoryboard = paintStoryboard;
module.exports.colorSet = colorSet;
