/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "iepbinder",
  "name": "IEPBinder",
  "title": "IEPBinder: School & Therapy",
  "subtitle": "Meetings, incidents, claims",
  free: true,
  "categories": [
    "PRODUCTIVITY",
    "EDUCATION"
  ],
  "promoText": "A binder with tabs for your child: meeting notes with dated action items, an incident log, and a tracker for therapy claims from paid to reimbursed.",
  "keywords": [
    "iep",
    "504 plan",
    "special education",
    "school meeting",
    "therapy",
    "superbill",
    "reimbursement",
    "incident log",
    "parent"
  ],
  "tryIt": "tap Start with a first name, then Add and choose Meeting. Save it, tap Add action to write a promise with an owner and due date, then open the Claims tab, add a claim, tap Mark submitted and Record outcome with a partial amount. The Overview counts update immediately.",
  "description": "IEPBinder is a three-tab binder on your phone for a child with an IEP, a 504 plan or private therapy.\n\n• Meetings: the date, type, who was there by role, your notes, and action items with an owner and a due date. Mark each one done, or drop it with a reason\n• Incidents: when, what happened, where, who reported it, how you found out, and a follow-up note. Move each one from logged to follow-up to closed\n• Claims: track each therapy claim from paid to submitted to reimbursed, part paid or denied, and resubmit when you need to. Outstanding is charged minus reimbursed, to the cent\n• Overview: actions due, claims waiting on reimbursement, and incidents this month, plus what is due next\n• Share a one-page PDF of a meeting, a claims table for a date range with totals, or a CSV of everything\n• One binder for each child, identified by a first name or initials\n• No account. Your records stay on your device.\n\nIEPBinder keeps your own notes and does arithmetic on the amounts you enter. It does not submit claims, look up insurers, include codes or plan rules, or explain rights. Your notes. Not legal, educational or insurance advice.",
  "purpose": "IEPBinder keeps a parent's own notes in three tabs: school meetings with action items, incident reports, and therapy payments with reimbursement claims, so promises and follow-ups are not lost between meetings.",
  "audience": "parents and guardians of a child with an IEP, a 504 plan or private therapy.",
  "regulated": "not applicable. IEPBinder is the parent's personal record. It gives no legal, educational or medical advice, does not contact schools or insurers, and stores no student IDs or diagnosis codes; the child is a first name or initials.",
});
