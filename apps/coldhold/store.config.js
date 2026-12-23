/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
// The text of each App Store locale is one file in store/listing/, named after the locale. en-US is the source.
const fs = require('node:fs');
const path = require('node:path');
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

const LISTINGS = path.join(__dirname, 'store', 'listing');
const listings = Object.fromEntries(
  fs
    .readdirSync(LISTINGS)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => [path.basename(file, '.json'), JSON.parse(fs.readFileSync(path.join(LISTINGS, file), 'utf8'))]),
);
const { 'en-US': english, ...locales } = listings;

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'coldhold',
  name: 'ColdHold',
  ...english,
  locales,
  categories: ['PRODUCTIVITY', 'BUSINESS'],
  free: true,
  reminders: true,
  tryIt:
    'on the first screen, leave the counts as they are and tap Add 3 units. Tap Start round, type a temperature below the limit, type your initials and tap Save reading. On the next unit type a temperature above its limit: the button changes to Choose action. Tap it, pick what was done, and tap Save reading; a recheck reminder is offered. Share the log as a PDF from Log > Share log.',
  purpose:
    'ColdHold is a temperature log for fridges, freezers and hot-holding units. Staff go from unit to unit and type each reading, the app compares it with the limit the business sets and asks what was done when it is out of range, so the log is complete and ready to share.',
  audience: 'owners, managers and shift leads of small restaurants, cafes and food trucks.',
  regulated:
    "not applicable. ColdHold keeps the business's own temperature records against limits the business chooses. It does not certify food safety or compliance with any regulation and is not affiliated with any inspection authority.",
});
