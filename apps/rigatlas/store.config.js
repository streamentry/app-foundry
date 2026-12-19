/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');
const locales = require('./store-locales.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  locales,
  "slug": "rigatlas",
  "name": "RigAtlas",
  "title": "RV Maintenance Log: RigAtlas",
  "subtitle": "Motorhome service & checklists",
  "categories": [
    "TRAVEL",
    "PRODUCTIVITY"
  ],
  "assetNoun": "rig",
  "promoText": "Service intervals by months, miles or generator hours, odometer readings and your own winterize checklists, all on your phone.",
  "keywords": [
    "camper",
    "travel trailer",
    "fifth wheel",
    "van",
    "generator hours",
    "winterize",
    "odometer",
    "schedule",
    "tracker",
    "repair"
  ],
  "releaseNotes": locales['en-CA'].releaseNotes,
  "tryIt": "tap Add rig, enter a name and pick a rig type, then tap the + button beside Index to add a component such as Chassis oil with an interval in months and miles. Tap Log service, enter the odometer reading and save; tap a meter card to update the odometer.",
  "description": "RigAtlas keeps the service record for your motorhome, travel trailer, fifth wheel or camper van — on your phone, with no account.\n\n• Set your own intervals for each component in months, miles or kilometres, and generator or engine hours — RigAtlas shows whichever comes due first\n• Log every service with the date, odometer and hour readings, shop or DIY, cost and the manual page you followed\n• Keep odometer and generator-hour readings in one place; RigAtlas checks before a meter goes backwards\n• Write your own de-winterize and winterize checklists, with optional starter items you can edit\n\nRigAtlas Pro adds more rigs, date reminders, CSV export and backup & restore.\n\nRigAtlas is a record keeper. Intervals come from you and your manuals; it does not provide manufacturer schedules, read manuals, or certify that a rig is roadworthy or safe."
});
