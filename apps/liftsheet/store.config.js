/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "liftsheet",
  "name": "LiftSheet",
  "title": "LiftSheet: Car Inspection",
  "subtitle": "Vehicle inspection estimates",
  free: true,
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  "promoText": "Grade each system OK, Watch or Fix, price the work on the same sheet, and record every customer decision. Share a PDF report or estimate.",
  "keywords": [
    "inspection",
    "mechanic",
    "estimate",
    "vehicle",
    "auto repair",
    "checklist",
    "shop",
    "quote",
    "car"
  ],
  "tryIt": "tap New inspection, enter a make and model, then tap Start inspection. Tap FIX on Brakes, tap Add line, choose Labor, enter 1:30 and a rate, and save. Tap Estimate, then Approve on the line and save the record. Share PDF opens the share sheet.",
  "description": "LiftSheet turns one pass over a car into a graded inspection and a repair estimate on the same sheet.\n\n• A vertical sheet of systems, each graded OK, Watch or Fix with one thumb tap, in words and symbols\n• Price a Watch or Fix item in place: labor by hours and minutes at your shop rate, parts with your markup, fees and sublet work\n• Every line shows its arithmetic, in whole cents, rounded once per line\n• Record each customer decision per line: who answered, when and how. Approved and declined totals stay separate, and declined work stays on the sheet\n• Share a PDF inspection report or estimate, or text the customer the figures\n• Inspection numbers are never reused, even if you delete a sheet\n• Export CSV, back up and restore. No account. Your records stay on your device.\n\nLiftSheet is free. It is a record keeper: you grade the car and type every rate and price yourself. It has no labor-time guides, parts catalogue or price lookup. A decision record notes who answered, when and how; it is not an electronic signature. LiftSheet is not a safety or roadworthiness inspection and gives no legal, tax or accounting advice.",
  "purpose": "LiftSheet turns one pass over a car into a graded inspection and a repair estimate on the same sheet: grade each area, add labor and parts lines, record the customer's approval and share a PDF.",
  "audience": "mobile mechanics and small one-to-three bay repair shops.",
  "regulated": "not applicable. LiftSheet records the mechanic's own findings and prices; it is not a state safety or emissions inspection and certifies nothing.",
});
