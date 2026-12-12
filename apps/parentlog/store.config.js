/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "parentlog",
  "name": "ParentLog",
  "title": "ParentLog: Shared Care Log",
  "subtitle": "Handovers, incidents, expenses",
  free: true,
  "categories": [
    "LIFESTYLE",
    "PRODUCTIVITY"
  ],
  "promoText": "A calm private log for shared care. Note handovers with times, jot incidents as facts, split costs to the cent, and share a dated PDF when you choose.",
  "keywords": [
    "co-parenting",
    "handover",
    "parenting",
    "child expenses",
    "shared care",
    "parent log",
    "journal"
  ],
  "tryIt": "tap Skip on the first screen (or add a child name), then Log, then Handover. Change Scheduled to an earlier time and tap Save to see a late handover. Log an Expense with a share percent to see the balance on Home. Open an entry, tap Edit and change it to see a revision in History. Share icon on Home opens the PDF report.",
  "description": "ParentLog is a private, single-phone log for parents who share care of a child. It keeps a calm record of handovers, incidents and shared costs.\n\n• Log a handover in seconds: scheduled time, actual time, place and outcome. Late minutes are counted for you\n• A week strip shows each day's handovers as a symbol, so a late or missed one stands out\n• Jot an incident as short facts: when, what happened, who was there and what follows\n• Log an expense, enter the other parent's share you agreed, and see a running balance to the cent\n• Move an expense from owed to requested to settled, disputed or waived\n• Edits are kept as revisions. Entries are never silently changed, and withdrawing one keeps it in the log with your reason\n• Share a dated PDF for a date range, or export every entry as CSV\n• Back up and restore. No account, no ads, no tracking. Everything stays on your phone\n\nParentLog is a personal record that you write yourself. It is a private log on one phone and is not tamper-proof. It does not give legal advice, does not message the other parent, and does not verify anything. Shares and amounts are the numbers you enter.",
  "purpose": "ParentLog keeps a calm, factual single-phone record of handovers, incidents and shared costs for parents who share care of a child, with late minutes counted and a week view of handovers.",
  "audience": "separated parents who share care.",
  "regulated": "not applicable. ParentLog is a private personal record. It gives no legal advice, does not contact the other parent or any court, and stores children by first name or initials only.",
});
