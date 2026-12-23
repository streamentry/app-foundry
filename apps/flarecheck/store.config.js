/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "flarecheck",
  "name": "FlareCheck",
  "title": "FlareCheck: Fire Inspection",
  "subtitle": "Safety checklist & PDF report",
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  free: true,
  reminders: true,
  "promoText": "Walk a building item by item with Pass, Deficient or N/A, carry open deficiencies to the next visit, and share a PDF report the moment you finish.",
  "keywords": [
    "extinguisher",
    "alarm",
    "sprinkler",
    "deficiency",
    "walkthrough",
    "building",
    "inspector",
    "audit",
    "site",
    "visit",
    "form",
    "smoke"
  ],
  "tryIt": "tap Add your first site, enter a name, then Start inspection and walk the starter checklist marking a few items Pass, one Deficient and one N/A. Tap Finish walk, then Share PDF.",
  "description": "FlareCheck turns an inspection walk into a finished report. Add a site, walk your checklist one item at a time with large Pass, Deficient and N/A buttons, and share a PDF as soon as you finish.\n\n• Big result buttons built for gloves and poor light\n• A progress line such as 12 of 30 answered, and the next unanswered item scrolls into view\n• Mark a deficiency Minor, Major or Critical with a note\n• Open deficiencies carry forward to the next visit until you mark them corrected\n• Each site shows when its next inspection is due, from the interval you choose\n• Edit your own checklists. A general starter list with plain headings is included\n• Optional reminders before a site is due\n• Export a CSV, save a backup and restore it\n• No account. Your records stay on your device.\n\nFlareCheck is a personal record keeper. The report says findings were recorded by the inspector. It does not judge whether a building meets any code or standard, and it is not a certification or a legal record. Checklists and intervals are what you enter. Not affiliated with any standards body.",
  "purpose": "FlareCheck turns a fire-safety inspection walk into a finished report: the inspector marks each checklist item Pass, Deficient or N/A, deficiencies carry forward to the next visit, and a PDF is ready when the walk ends.",
  "audience": "independent fire inspectors and fire-protection service technicians.",
  "regulated": "not applicable. FlareCheck records the inspector's own findings; it does not certify that a building complies with any fire code or standard and includes no code text.",
});
