/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');
const locales = require('./store-locales.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  locales,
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
    "credential",
    "ce credits",
    "expiration",
    "continuing education",
    "pdu",
    "expiry",
    "reminder",
    "ledger"
  ],
  "releaseNotes": "• Set credits with ±0.25 keys and quick picks\n• On a new entry, reuse a recent activity with one tap\n• Before a restore, CertOak shows the backup date and what it holds\n• VoiceOver reads the home counters as full sentences",
  "tryIt": "tap Add your first certification, enter a name, cycle dates and the credits required, then open it and log an activity with credits. The cycle dial and pace update immediately.",
  "description": "CertOak keeps your IT certification renewals in one place: the cycle dates, the continuing-education credits you need, and every course, webinar and conference you have logged against them.\n\n• A cycle dial for each certification: credits logged against time elapsed\n• Days left, credits remaining and the pace per month you need to finish on time\n• An evidence ledger: date, activity, provider, category, credits and a certificate number or link\n• Set credits with keys and quick picks, and reuse a recent activity with one tap\n• Mark entries as submitted to your issuer once you have reported them\n• Start the next cycle when you renew — earlier cycles and their entries are kept\n• No account. Your records stay on your device.\n\nCertOak Pro adds more certifications, reminders before cycle ends and fee dates (and when your pace slips), a CSV evidence ledger export, and backup & restore.\n\nCertOak is a personal record keeper. Requirements, dates and credit amounts are what you enter. It does not connect to any certification body, cannot tell you whether credits were accepted, and is not a compliance certificate. Not affiliated with any certification issuer. The app is in English."
});
