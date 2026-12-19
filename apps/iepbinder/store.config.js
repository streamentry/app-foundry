/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');
const locales = require('./store-locales.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "iepbinder",
  "name": "IEPBinder",
  "title": "IEPBinder: School & Therapy",
  "subtitle": "Meetings, incidents, claims",
  free: true,
  purpose: "IEPBinder is a personal record keeper for parents of a child with an IEP, a 504 plan or private therapy. The parent records school meetings with dated action items, incidents at school, and therapy claims from paid to reimbursed, so promises, follow-ups and money owed are not lost between meetings. Everything is stored on the device.",
  audience: "parents and carers who coordinate a child's school support or therapy and keep their own notes. Children do not use the app; records identify a child by first name or initials only.",
  regulated: "not applicable. IEPBinder keeps the parent's own notes and does arithmetic on amounts the parent types. It does not submit insurance claims, contact schools or insurers, include billing codes or plan rules, or give legal, educational or insurance advice, and it includes no third-party protected material.",
  locales,
  "categories": [
    "PRODUCTIVITY",
    "EDUCATION"
  ],
  "promoText": "A binder with tabs for your child: meeting notes with dated action items, an incident log, and a tracker for therapy claims from paid to reimbursed.",
  "keywords": [
    "iep",
    "504 plan",
    "special education",
    "tracker",
    "meeting",
    "binder",
    "superbill",
    "reimbursement",
    "incident log",
    "parent"
  ],
  "tryIt": "tap Start with a first name, then Add and choose Meeting. Save it, tap Add action to write a promise with an owner and due date, then open the Claims tab, add a claim, tap Mark submitted and Record outcome with a partial amount. The Overview counts update immediately.",
  "description": "IEPBinder is a three-tab binder on your phone for a child with an IEP, a 504 plan or private therapy.\n\n• Meetings: the date, type, who was there by role, your notes, and action items with an owner and a due date. Mark each one done, or drop it with a reason\n• Incidents: when, what happened, where, who reported it, how you found out, and a follow-up note. Move each one from logged to follow-up to closed\n• Claims: track each therapy claim from paid to submitted to reimbursed, part paid or denied, and resubmit when you need to. Outstanding is charged minus reimbursed, to the cent\n• Overview: actions due, claims waiting on reimbursement, and incidents this month, plus what is due next\n• Share a one-page PDF of a meeting, a claims table for a date range with totals, or a CSV of everything\n• One binder for each child, identified by a first name or initials\n• No account. Your records stay on your device.\n\nIEPBinder keeps your own notes and does arithmetic on the amounts you enter. It does not submit claims, look up insurers, include codes or plan rules, or explain rights. Your notes. Not legal, educational or insurance advice."
});
