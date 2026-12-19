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
  "releaseNotes": "• A date you set for a system now clears once you log a service on or after it; your repeat interval takes over.\n• Progress lines show how far each system is through its interval.\n• Tap a contractor you used before instead of typing it again.\n• Leaving a form with unsaved edits asks first, and work dates can't be in the future.\n• VoiceOver and TalkBack read dates in full and say the new due date after each save.\n• Restore shows what a backup holds and offers to back up first.",
  "promoText": "Septic pump-outs, well tests, propane and generator service: see what is overdue and keep every record on your phone.",
  "keywords": [
    "tank",
    "pump out",
    "propane",
    "generator",
    "sump pump",
    "water softener",
    "maintenance",
    "reminder",
    "rural",
    "inspection"
  ],
  "tryIt": "tap Add system, enter a name, choose a type such as Septic, set a repeat interval in months and save; then open the system and tap Log service. The home screen shows what is overdue and what is due in the next 30 days.",
  "description": "Acrefolio keeps the service history for the systems behind a rural home — septic tank, private well, propane, generator, sump pump and water softener — in one place on your phone.\n\n• See what's overdue and what's due in the next 30 days at a glance\n• Log every pump-out, test and repair with date, contractor, cost and notes\n• Set your own repeat interval or next date for each system\n• No account. Your records stay on your device.\n\nAcrefolio Pro adds more systems, due-date reminders, CSV export for buyers and inspectors, and backup & restore.\n\nAcrefolio is a record keeper. It does not give water-safety, health or code-compliance advice."
});
