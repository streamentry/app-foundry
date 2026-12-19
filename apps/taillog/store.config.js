/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "taillog",
  "name": "TailLog",
  "title": "TailLog: Aircraft Maintenance",
  "subtitle": "Tach hours & inspections due",
  "categories": [
    "PRODUCTIVITY",
    "UTILITIES"
  ],
  free: true,
  reminders: true,
  "promoText": "See what is left on every maintenance item, in hours or days, whichever comes first, from your own intervals and your current tach.",
  "keywords": [
    "pilot",
    "owner",
    "logbook",
    "hobbs",
    "annual",
    "plane",
    "aviation",
    "airplane",
    "elt",
    "transponder",
    "oil",
    "reminder",
    "tracker",
    "log"
  ],
  "tryIt": "tap Add your aircraft, enter a tail number and the current tach, keep the starter items, then open an item, set its interval and when it was last done. The home screen ranks items by what is left. Log maintenance to reset an item.",
  "description": "TailLog helps an aircraft owner keep track of what maintenance is coming due, by tach hours and by calendar, and keep a personal record of what the mechanic did.\n\n• Next due, ranked: every item shows what is left, in hours or days, whichever comes first, with the limit that binds marked\n• Your own intervals in hours, in months, or both, with an optional \"due at end of calendar month\" rule\n• Exact tach hours stored in tenths; a lower reading must be confirmed as a correction, so the tach never goes backwards silently\n• Log maintenance: date, tach, what was done, who did it, certificate number as text, and the items it satisfied\n• Five editable starter items (annual inspection, oil change, ELT battery, transponder check, pitot-static check) with no intervals imposed on you\n• Optional local reminders on the day a calendar-based item becomes due soon\n• Export your log or your items as CSV, and back up or restore your records\n• No account. Your records stay on your device.\n\nTailLog is a personal record keeper. Intervals, dates and tach readings are what you enter. It is not the official aircraft logbook, does not connect to any authority or mechanic, and cannot tell you whether an aircraft is legal to fly. Always follow your mechanic and the rules that apply to you.",
  "purpose": "TailLog shows an aircraft owner which maintenance items are coming due by tach hours and by calendar, using intervals the owner sets, and keeps a personal record of what the mechanic did.",
  "audience": "owners of light aircraft.",
  "regulated": "not applicable. TailLog is the owner's personal reminder list and notes. It is not an official aircraft logbook, does not record return-to-service sign-offs, determine airworthiness or replace the mechanic's records, and includes no regulatory text.",
});
