/* eslint-disable @typescript-eslint/no-require-imports -- Expo loads config plugins with require() (CommonJS). */
/**
 * The colour of Android's start screen, light and dark. Expo's template has one white colour for both modes, so the
 * app flashed white at every start in dark mode. Android 12 and later draws the app icon on this colour; older
 * versions show the colour alone, where the template stretched the icon over the whole screen.
 */
const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} = require('expo/config-plugins');

const COLOR = 'splashscreen_background';
const START = { name: 'Theme.App.SplashScreen', parent: 'AppTheme' };
/** The theme that takes over before the first screen is drawn; without a colour its window is grey for a moment. */
const APP = { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' };
const ITEMS = [
  [START, 'android:windowBackground'],
  [START, 'android:windowSplashScreenBackground'],
  [APP, 'android:windowBackground'],
];

const startColors = (xml, value) =>
  AndroidConfig.Colors.assignColorValue(xml, { name: COLOR, value });

const startStyle = (xml) =>
  ITEMS.reduce(
    (styles, [parent, name]) =>
      AndroidConfig.Styles.assignStylesValue(styles, {
        add: true,
        parent,
        name,
        value: `@color/${COLOR}`,
      }),
    xml,
  );

function withAndroidStartColors(config, { light, dark }) {
  const day = withAndroidColors(config, (c) => ({
    ...c,
    modResults: startColors(c.modResults, light),
  }));
  const night = withAndroidColorsNight(day, (c) => ({
    ...c,
    modResults: startColors(c.modResults, dark),
  }));
  return withAndroidStyles(night, (c) => ({ ...c, modResults: startStyle(c.modResults) }));
}

module.exports = withAndroidStartColors;
module.exports.startColors = startColors;
module.exports.startStyle = startStyle;
