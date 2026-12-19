/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "labtrend",
  "name": "LabTrend",
  "title": "LabTrend: Lab Result Tracker",
  "subtitle": "Chart the results you type",
  free: true,
  purpose: "LabTrend is a personal record keeper that charts lab results the user types in (for example HbA1c or cholesterol) over time, with the user's medication changes marked on the same dates, so they can bring a clear summary to an appointment. Everything is stored on the device.",
  audience: "adults tracking their own results, and family carers tracking results for someone they look after.",
  regulated: "not applicable. LabTrend is not a medical device: it does not read reports, set reference ranges, interpret results, diagnose or give medical advice, and it is not a medical record. It only draws the numbers and optional ranges the user types. It includes no third-party protected material.",
  locales: require('./store-locales.cjs'),
  "categories": [
    "HEALTH_AND_FITNESS",
    "PRODUCTIVITY"
  ],
  "promoText": "Type in your lab results and see each test as a chart over time, with your medication changes marked on the same dates. Share a one-page summary for your appointment.",
  "keywords": [
    "lab results",
    "blood test",
    "hba1c",
    "cholesterol",
    "trend",
    "chart",
    "medication",
    "carer",
    "tracker"
  ],
  "tryIt": "Add a test (name and unit), then tap Add result and type a value and date. Add a few more results to see the line, tap a point to see its value, then add a medication from the pill icon to see its dated marker. Tap the document icon to share a one-page PDF.",
  "description": "LabTrend draws the lab results you type as a chart over time, so you can see whether a number is moving before your next appointment.\n\n• Add a test with its name and unit, then type each result with its date. Values are kept exactly as typed, with the decimals your report shows\n• One large chart per test on graph paper, with a table behind it and a spoken summary for screen readers\n• If you copy the range printed on your report, it is shown as a shaded band and results are described as within, above or below the range you entered\n• Enter medications with dose, schedule and dates. Starts, dose changes and stops appear as dashed markers on the same time axis\n• If the unit changes between results, the line breaks and the change is labelled. Nothing is converted\n• Follow more than one person if you help care for someone. Use first names or initials only\n• Share a one-page PDF summary: a small chart and the last three values for up to six tests, plus your medication list with change dates\n• Export CSV, back up and restore. No account. Your records stay on your device.\n\nLabTrend is a record keeper for numbers you type. It does not read reports, set ranges, interpret results, diagnose or give medical advice, and it is not a medical record. Talk to your clinician about your results."
});
