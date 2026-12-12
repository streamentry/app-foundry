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
  "description": "SweepProof is a visit log for small commercial cleaning businesses. Each site says which days it should be cleaned, and Today shows which sites are expected, in progress, done or missed.\n\n• Each site has its own checklist of areas and tasks that you edit\n• Start a visit in two taps. A timer runs from the moment you start\n• Mark every task Done, Skipped with a reason, or Issue with a note\n• Finish a visit to record the end time and duration in whole minutes\n• Closed visits are not edited. Corrections are added as dated addenda\n• Missed days are worked out from the days a site should be cleaned and shown, not hidden\n• A monthly PDF for each site with counts, a visit table and the issues list. Share it, or send a text or email summary\n• Export CSV, back up and restore. No account. Your records stay on your device.\n\nSweepProof is a record keeper. It stores what you enter and the times your phone records. It does not verify that cleaning took place, track location, or give health, safety or compliance advice.",
  "purpose": "SweepProof is a visit log for commercial cleaning: each site has its schedule and checklist, a visit is timed from start to finish with tasks marked done or skipped, and a report shows the property manager the clean happened.",
  "audience": "owners and crew leads of small commercial cleaning businesses.",
});
