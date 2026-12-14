/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "scalerota",
  "name": "ScaleRota",
  "title": "Reptile Tracker: ScaleRota",
  "subtitle": "Feeding, sheds & weight log",
  "categories": [
    "LIFESTYLE",
    "PRODUCTIVITY"
  ],
  "assetNoun": "animal",
  "promoText": "One-tap Fed, Refused, Shed and Weigh buttons for every animal, with days since the last meal and the next feeding day.",
  "keywords": [
    "snake",
    "gecko",
    "python",
    "lizard",
    "bearded dragon",
    "tortoise",
    "turtle",
    "chameleon",
    "pet care",
    "enclosure",
    "vivarium",
    "herp"
  ],
  "releaseNotes": "• Weight chart: the last 12 weigh-ins on each animal's page\n• Filter the care log by feeds, sheds, weights, care or notes\n• Friendlier dates, such as \"Last shed 4 Dec · 10 days ago\"\n• Screen reader users can log Fed, Refused, Shed or Weigh from the animal tile\n• A recovery copy lets you undo a restore or Delete all",
  "tryIt": "tap Add your first animal, enter a name and feeding interval, then use the Fed, Refused, Shed and Weigh buttons on its tile. Undo is offered after each tap.",
  "description": "ScaleRota is a fast care log for reptile keepers. Every animal gets a roster tile with one-tap Fed, Refused, Shed and Weigh buttons — log it the moment it happens, undo if you tapped the wrong one.\n\n• Days since the last meal and the next feeding day from your own interval\n• Refusals in a row, last shed and the days between recent sheds\n• Weights in grams and length in cm, with the change since the last weigh-in and a chart of the last 12 weigh-ins\n• Filter an animal's care log to feeds, sheds, weights, enclosure care or notes\n• Enclosure care: spot clean, full clean, substrate, water, bulb/UVB\n• Restored the wrong backup or deleted everything by mistake? Put your records back from the recovery copy\n• No account. Your records stay on your device.\n\nScaleRota Pro adds more animals, feeding-day reminders, CSV export and backup & restore.\n\nScaleRota is a record keeper. It does not give veterinary, health or husbandry advice and does not suggest feeding schedules. If you're worried about your animal, contact a reptile veterinarian."
});
