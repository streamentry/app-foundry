/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "certoak",
  "name": "CertOak",
  "title": "IT Cert & CPE Tracker: CertOak",
  "subtitle": "Renewal dates & learning log",
  "categories": [
    "PRODUCTIVITY",
    "EDUCATION"
  ],
  "assetNoun": "certification",
  "promoText": "Track each certification cycle: credits logged against time left, the pace you need, and an evidence ledger for your renewal.",
  "keywords": [
    "certification",
    "renewal",
    "ce credits",
    "cpe",
    "continuing education",
    "pdu",
    "expiry",
    "reminder",
    "ledger"
  ],
  "releaseNotes": "• See your credits by category on each cycle\n• Log again: repeat an activity with one tap (evidence and status start fresh)\n• A count of entries without evidence under the ledger total\n• VoiceOver and TalkBack read dates in words",
  "tryIt": "tap Add your first certification, enter a name, cycle dates and the credits required, then open it and log an activity with credits. The cycle dial and pace update immediately.",
  "description": "CertOak keeps your IT certification renewals in one place: the cycle dates, the continuing-education credits you need, and every course, webinar and conference you have logged against them.\n\n• A cycle dial for each certification: credits logged against time elapsed\n• Days left, credits remaining and the pace per month you need to finish on time\n• An evidence ledger: date, activity, provider, category, credits and a certificate number or link\n• Mark entries as submitted to your issuer once you have reported them\n• Start the next cycle when you renew — earlier cycles and their entries are kept\n• No account. Your records stay on your device.\n\nCertOak Pro adds more certifications, reminders before cycle ends and fee dates (and when your pace slips), a CSV evidence ledger export, and backup & restore.\n\nCertOak is a personal record keeper. Requirements, dates and credit amounts are what you enter. It does not connect to any certification body, cannot tell you whether credits were accepted, and is not a compliance certificate. Not affiliated with any certification issuer."
});
