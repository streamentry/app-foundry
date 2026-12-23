/* eslint-disable @typescript-eslint/no-require-imports -- scripts/store/play-upload.mjs loads this file with require() (CommonJS). */
// Translated Google Play listings, put together from the same files as the App Store ones: store/listing/ (App Store languages)
// and store/listing-play/ (languages only Google Play has). en-US is store/play.json.
const fs = require('node:fs');
const path = require('node:path');

/** Odia is an App Store language that Google Play does not take; en-US is uploaded from store/play.json. */
const NOT_ON_PLAY = ['en-US', 'or-IN'];

const read = (folder) =>
  fs
    .readdirSync(path.join(__dirname, 'store', folder))
    .filter((file) => file.endsWith('.json'))
    .map((file) => [path.basename(file, '.json'), JSON.parse(fs.readFileSync(path.join(__dirname, 'store', folder, file), 'utf8'))]);

module.exports = Object.fromEntries(
  [...read('listing'), ...read('listing-play')]
    .filter(([locale]) => !NOT_ON_PLAY.includes(locale))
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([locale, l]) => [locale, { playTitle: l.title, playShort: l.playShort, playFull: l.description }]),
);
