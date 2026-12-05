/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "acrefolio",
  "name": "Acrefolio",
  "title": "Septic & Well Log: Acrefolio",
  "subtitle": "Home service & upkeep dates",
  "categories": [
    "PRODUCTIVITY",
    "LIFESTYLE"
  ],
  "assetNoun": "system",
  "promoText": "Septic pump-outs, well tests, propane and generator service: see what is overdue and keep every record on your phone.",
  "keywords": [
    "septic tank",
    "pump out",
    "water well",
    "propane",
    "generator",
    "sump pump",
    "softener",
    "maintenance",
    "tracker",
    "reminder"
  ],
  "tryIt": "tap Add your first system, choose a type such as Septic tank, set a repeat interval and save; then open the system and add a service record. The home screen shows what is overdue and what is due in the next 30 days.",
  "description": "Acrefolio keeps the service history for the systems behind a rural home — septic tank, private well, propane, generator, sump pump and water softener — in one place on your phone.\n\n• See what's overdue and what's due in the next 30 days at a glance\n• Log every pump-out, test and repair with date, contractor, cost and notes\n• Set your own repeat interval or next date for each system\n• No account. Your records stay on your device.\n\nAcrefolio Pro adds more systems, due-date reminders, CSV export for buyers and inspectors, and backup & restore.\n\nAcrefolio is a record keeper. It does not give water-safety, health or code-compliance advice."
});
