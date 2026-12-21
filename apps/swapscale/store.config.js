/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'swapscale',
  locales: require('./store-locales.cjs'),
  name: 'Swapscale',
  free: true,
  title: 'Unit Converter: Swapscale',
  subtitle: 'Every unit at once, no ads',
  categories: ['UTILITIES', 'REFERENCE'],
  promoText: 'Type once, read every unit: length, weight, cooking volumes, temperature, fuel economy and more. Offline, no ads, no account.',
  // Apple already indexes the title and subtitle (unit, converter, every, once, ads): keywords add only new words.
  keywords: ['metric', 'imperial', 'cooking', 'cups', 'ml', 'kg', 'lb', 'celsius', 'fahrenheit', 'mpg', 'feet', 'inches', 'offline', 'measure', 'calculator'],
  tryIt:
    'the converter opens on Length. Type an amount on the keypad; the orange number is the result and the All units list shows the value in every unit of the category. Tap a category chip at the top (Weight, Volume, Temperature, Fuel economy…), tap a plate to choose its unit, and tap the round orange button between the plates to swap direction. Settings sets the number of significant digits.',
  purpose:
    'Swapscale converts units of length, weight, volume (including US and UK cooking measures), temperature, area, speed, time, digital storage, pressure, energy and fuel economy. It works fully offline: you type an amount and it shows the result in the chosen unit and in every other unit of that category at once.',
  audience: 'adults who need quick conversions at home, in the kitchen, while travelling, studying or doing DIY.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor, and the app sends no notifications. The Privacy, Support and Terms links in Settings open in Safari. The system review prompt (SKStoreReviewController) may appear after repeat use.',
  regulated: 'not applicable. Swapscale is a general unit converter; it makes no medical, legal, financial or calibration claims and does not convert currency.',
  description:
    "Swapscale is a unit converter that shows the answer the moment you type, and every other unit right under it.\n\nType 1.5 cups and read 354.882 mL, 0.354882 L, 12 fl oz and 24 tbsp without picking anything else. Tap the orange disc to swap direction. Each category remembers the pair you used last.\n\n• 11 categories: length, weight, volume, temperature, area, speed, time, data, pressure, energy and fuel economy\n• US and UK cooking measures: cups, tablespoons, teaspoons, fluid ounces, pints and gallons\n• Fuel economy that converts correctly between L/100 km, km/L and US or UK mpg\n• Exact definitions: an inch is 25.4 mm, a pound is 0.45359237 kg, a US gallon is 3.785411784 L\n• A built-in keypad, so the keyboard never covers the answer\n• Your choice of 4, 6 or 10 significant digits\n• In 34 languages with your own decimal mark, light and dark appearance, large text and VoiceOver labels\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nCurrency is not included, because exchange rates need the internet. Swapscale is free.",
});
