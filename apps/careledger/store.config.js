/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');
const locales = require('./store-locales.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "careledger",
  "name": "CareLedger",
  "title": "CareLedger: Bills & Care Log",
  "subtitle": "Medical bills, EOBs, appeals",
  free: true,
  purpose: "CareLedger is a personal record keeper for people who manage medical bills for a parent or partner. The user types each bill and the plan's statement (explanation of benefits), sees the difference between them in plain numbers, and tracks payments made elsewhere, appeal checklists, care expenses and tasks. Everything is stored on the device.",
  audience: "adult family caregivers who handle bills and paperwork for someone else.",
  regulated: "not applicable. CareLedger only records what the user types and does arithmetic. It does not connect to providers, insurers or health records, moves no money, never says a bill is wrong, and gives no medical, billing or legal advice. It includes no third-party protected material.",
  locales,
  "categories": [
    "PRODUCTIVITY",
    "LIFESTYLE"
  ],
  "promoText": "Put each medical bill next to the plan's statement you type in, see the difference in plain numbers, and keep care expenses and tasks in one private log.",
  "keywords": [
    "medical bills",
    "eob",
    "caregiver",
    "appeal",
    "care expenses",
    "parent care",
    "statement",
    "paperwork"
  ],
  "tryIt": "tap Start, then Add bill. Type a provider and amounts, tap Add statement and type the four numbers; the difference is shown in words. Plan to pay then Record payment, or Ask why then Start appeal for the checklist. Care expenses and Tasks are the icons at the top of Home.",
  "description": "CareLedger is a private paper trail for the medical bills you manage for a parent or partner.\n\n• Add each bill with its dates and the amount it asks for\n• Type in the plan's statement (the explanation of benefits): billed, plan allowed, plan paid and your share\n• See the difference in plain words, such as \"Bill asks $150.50 more than the statement shows\". The app never says a bill is wrong\n• Follow every bill along four stations: Received, Matched, Appeal, Closed\n• Record a payment you made elsewhere, or start an appeal checklist you can edit\n• Set your own appeal-by date and see the days left\n• A dated history on every bill; paid, closed and void bills stay read-only and take notes\n• Care expenses by category with month totals and totals per person\n• Tasks with weekly or monthly repeat\n• Share a one-page PDF summary of a bill, export CSV, back up and restore\n• No account. Records stay on your device. Use a first name or initials, never a member number.\n\nCareLedger records what you type and does the arithmetic. It is not medical, billing or legal advice, and it moves no money."
});
