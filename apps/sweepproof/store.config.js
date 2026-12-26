/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "sweepproof",
  "name": "SweepProof",
  "title": "SweepProof: Cleaning Log",
  "subtitle": "Visit log & monthly report",
  free: true,
  purpose: "SweepProof is a visit log kept on one phone by the owner or crew lead of a small commercial cleaning business. Each site has its expected weekdays and a checklist; the user starts a timed visit and marks every task Done, Skipped with a reason, or Issue with a note. Closed visits cannot be edited (corrections are dated addenda) and a visit can be voided with a reason; missed days are derived from the expected weekdays. The app makes a monthly PDF for each site, exports CSV and backs up and restores, all on the device.",
  audience: "owners and crew leads of small commercial cleaning businesses (offices, clinics, shops) who need to show a property manager that contracted cleans happened.",
  regulated: "not applicable. SweepProof records what the user enters and the times the phone records; it does not verify that cleaning took place, does not use location, gives no health, safety, hygiene or compliance advice, and includes no third-party protected material.",
  locales: require('./store-locales.cjs'),
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  "promoText": "Log each cleaning visit with a checklist and timer, see which sites are expected today, and share a monthly report your property manager can read.",
  "keywords": [
    "cleaning",
    "janitorial",
    "checklist",
    "visit log",
    "timesheet",
    "report",
    "site",
    "schedule",
    "cleaner"
  ],
  "tryIt": "tap Add site, enter a name and save, add a task to the checklist, then tap Start visit, choose the site, mark the task Done and tap Finish visit. The Today ring updates. Open the site and tap Report, then Share PDF.",
  "description": "SweepProof is a visit log for small commercial cleaning businesses. Each site says which days it should be cleaned, and Today shows which sites are expected, in progress, done or missed.\n\n• Each site has its own checklist of areas and tasks that you edit\n• Start a visit in two taps. A timer runs from the moment you start\n• Mark every task Done, Skipped with a reason, or Issue with a note\n• Finish a visit to record the end time and duration in whole minutes\n• Closed visits are not edited. Corrections are added as dated addenda\n• Missed days are worked out from the days a site should be cleaned and shown, not hidden\n• Each site shows its last four weeks as a strip of days: done, done with issues, missed\n• Today lists the issues flagged in the last seven days, so you know what to follow up\n• A monthly PDF for each site with counts, a visit table and the issues list. Share it, or send a text or email summary\n• Export CSV, back up and restore. No account. Your records stay on your device. Anonymous usage statistics (app opens, session length, feature counts) are on to count monthly active installs until you turn them off in Settings.\n\nSweepProof is a record keeper. It stores what you enter and the times your phone records. It does not verify that cleaning took place, track location, or give health, safety or compliance advice."
});
