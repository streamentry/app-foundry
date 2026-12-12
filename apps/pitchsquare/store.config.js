/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "pitchsquare",
  "name": "PitchSquare",
  "title": "PitchSquare: Roof Estimator",
  "subtitle": "Roofing squares & PDF quotes",
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  free: true,
  "promoText": "Enter each roof plane and its pitch. See sloped area, squares, waste and bundles, price them from your own list and share a PDF estimate.",
  "keywords": [
    "estimate",
    "calculator",
    "pitch",
    "takeoff",
    "shingle",
    "contractor",
    "bundle",
    "measure",
    "area",
    "ridge",
    "slope",
    "bid",
    "material"
  ],
  "tryIt": "tap Start a roof job, enter a client name and create the job, add a plane (for example 30 ft by 20 ft at a pitch of 6), then open the Estimate segment, add a price item in the price list and add it as a line to see squares, bundles and the total.",
  "description": "PitchSquare turns roof plane measurements into squares, waste and a priced estimate you can share as a PDF.\n\n• Enter each roof plane as a footprint length and width, in feet and inches or metres, with its pitch as rise in 12\n• See the pitch factor, the sloped area of every plane and the working behind each number\n• Totals for squares, squares with waste, bundles, starter and ridge cap\n• Your own price list: units per square, per bundle, per linear foot, each or lump sum, with quantities filled in from the measurements\n• Subtotal, tax and total in exact cents\n• A PDF estimate for the client with the measurements, the lines and a validity period\n• Export your jobs as CSV and keep a backup file\n• No account. Your jobs and prices stay on your device.\n\nPitchSquare does arithmetic on the numbers you enter. It does not measure the roof, use aerial imagery or augmented reality, or include supplier prices. An estimate made with it is not an invoice, and it is not a building-code, safety or legal document.",
  "purpose": "PitchSquare turns roof plane measurements and pitch into squares, waste and bundles, prices them from the contractor's own price list and shares the estimate as a PDF before leaving the driveway.",
  "audience": "small roofing contractors and estimators.",
});
