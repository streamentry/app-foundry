/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "hullledger",
  "name": "HullLedger",
  "title": "Boat Maintenance: HullLedger",
  "subtitle": "Marine service & safety log",
  "categories": [
    "PRODUCTIVITY",
    "SPORTS"
  ],
  "assetNoun": "vessel",
  "promoText": "Service by months or engine hours, an honest hour meter, and the expiry dates on flares, extinguishers and beacon batteries.",
  "keywords": [
    "engine hours",
    "flare expiry",
    "outboard",
    "sailboat",
    "yacht",
    "impeller",
    "anode",
    "oil change",
    "tracker",
    "epirb"
  ],
  "releaseNotes": "• Next up: each vessel now leads with its most urgent overdue or expiring item.\n• While you type engine hours, a line shows how the number compares with your other readings.\n• Settings shows when you last made a backup file.\n• VoiceOver and TalkBack read dates and engine hours in words.",
  "tryIt": "tap Add your vessel, enter a name and engine hours, then add a service item with an interval in months or hours, and an equipment expiry date. Log a service from the item screen.",
  "description": "HullLedger keeps your boat's upkeep in one ledger on your phone: service by months or engine hours, the hour meter, and the expiry dates on your flares, extinguisher, beacon battery and documents.\n\n• Set your own interval for each service item — months, engine hours, or both. HullLedger flags whichever comes first.\n• Log each oil change, impeller or anode swap with date, engine hours, DIY or yard, cost and notes.\n• Keep the hour meter honest: readings can't go backwards unless you confirm the meter was replaced.\n• Track the expiry dates you copy from flares, extinguishers, EPIRB/PLB batteries, life-jacket cartridges, registration and insurance.\n• Keep your own launch-prep list and clear the ticks each season.\n• No account. Your records stay on your device.\n\nHullLedger Pro adds more vessels, reminders before service and expiry dates, CSV export for a buyer, surveyor or mechanic, and backup & restore.\n\nHullLedger is a record keeper. It is not a safety certification, inspection or regulatory compliance tool, and it does not tell you whether a boat or its equipment is safe, approved or compliant. Intervals and expiry dates come only from you."
});
