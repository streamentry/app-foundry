/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "coldhold",
  "name": "ColdHold",
  "title": "ColdHold: Food Temperature Log",
  "subtitle": "Fridge, freezer & hot holding",
  "categories": [
    "PRODUCTIVITY",
    "BUSINESS"
  ],
  free: true,
  reminders: true,
  "promoText": "Record fridge, freezer and hot-holding temperatures in two taps. Out-of-range readings need a corrective action and a recheck. Offline, no account.",
  "keywords": [
    "kitchen",
    "restaurant",
    "walk-in",
    "cooler",
    "cafe",
    "chef",
    "checklist",
    "corrective",
    "action",
    "safety",
    "thermometer",
    "catering"
  ],
  "tryIt": "tap Add fridge, name it and tap the max-limit suggestion, then open it from the board, type a temperature on the keypad and save. Type a value above the limit to see the required corrective action and the recheck reminder offer.",
  "description": "ColdHold is a clipboard for the walk-in door: a fast, honest temperature log for fridges, freezers, prep rails and hot holding.\n\n• Today's board shows which units are due for a check, with a thermometer scale on every row and the last reading marked on it\n• Record a temperature on a large keypad in a couple of taps; your initials are remembered on the device\n• You set each unit's limits. A reading outside them cannot be saved until you choose what you did about it from your own editable list, with a note\n• Offer yourself a recheck reminder in 30 minutes, and link the later reading as the recheck\n• Daily opening and closing checklists you define, ticked with initials and time, starting fresh every day\n• A day-by-day log of every reading, action and recheck; export CSV or share a text summary for any date range\n• Fahrenheit or Celsius, back up and restore, delete everything in Settings\n• No account, sensors or ads. Your records stay on your device and are not included in usage statistics. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings.\n\nColdHold is a personal log of the temperatures and actions you enter. The limits are yours, and the starting values it suggests are common references only: confirm them with your local food code. It does not read sensors, does not decide what is safe, and is not an inspection or food-safety record.",
  "purpose": "ColdHold is a fast temperature log for fridges, freezers and hot-holding units. Staff type a reading, the app compares it with the limit the business sets and asks for a corrective action when it is out of range, so the log is ready to show.",
  "audience": "owners, managers and shift leads of small restaurants, cafes and food trucks.",
  "regulated": "not applicable. ColdHold keeps the business's own temperature records against limits the business chooses. It does not certify food safety or compliance with any regulation and is not affiliated with any inspection authority.",
});
