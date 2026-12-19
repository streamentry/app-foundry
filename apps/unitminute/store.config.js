/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "unitminute",
  "name": "UnitMinute",
  "title": "UnitMinute: Therapy Unit Timer",
  "subtitle": "Session timer & 8-minute math",
  free: true,
  purpose: "UnitMinute is a session timer and unit calculator kept on one phone by a therapist in a small or solo practice. The user starts a timer for each service segment of a session and switches between services; the app applies the published Medicare 8-minute rule arithmetic (CMS Medicare Claims Processing Manual, Pub. 100-04, Ch. 5, section 20.2) and shows each step, using only the service codes the user types. A session is confirmed and logged read-only, and a correction is an amended copy with a reason. The app also tracks claims the user submitted, denied or appealed, with the appeal-by dates the user sets. It makes a PDF day sheet, exports CSV and backs up and restores, all on the device, with no account.",
  audience: "physical, occupational and speech therapists in small or solo practices.",
  regulated: "not applicable. UnitMinute is arithmetic and records only: it is not billing, coding, clinical, legal or tax advice and does not check claims against any payer's rules. It stores only a short client code, never names, dates of birth or diagnoses, is not a medical device, and includes no third-party protected material (no code list, fee schedule or payer rule is shipped).",
  locales: require('./store-locales.cjs'),
  "categories": [
    "PRODUCTIVITY",
    "BUSINESS"
  ],
  "promoText": "Time each service, see the 8-minute rule worked out line by line, and track denied claims with the appeal dates you set. Records and arithmetic only.",
  "keywords": [
    "therapy",
    "timer",
    "units",
    "8 minute rule",
    "physical therapy",
    "occupational",
    "speech",
    "denial",
    "appeal",
    "session"
  ],
  "tryIt": "tap Set up your services: enter a service code or two, then Start. Type a client code like JD-04, tap a service pill to start timing, tap another to switch, then Finish. The units and the arithmetic show on the session; Log session makes it read-only. Claims, from the top of Today, tracks a denied claim and the appeal-by date you set.",
  "description": "UnitMinute is a session timer for therapists in small or solo practices. It times each service you give, then shows the unit arithmetic with every step.\n\n• One dial: the ring fills in 15-minute laps with a tick at the 8-minute mark, and the centre shows timed minutes over units\n• Tap a service to start timing it, tap another to switch, pause or finish. The start time is saved, so the timer survives a restart\n• Your own service codes, timed or untimed. The app ships no code list\n• The Medicare 8-minute rule arithmetic, as published in the CMS Medicare Claims Processing Manual, Pub. 100-04, Ch. 5, section 20.2, with each step as a line of arithmetic. When remainders tie, you choose. Your payer may differ\n• Confirm minutes before logging. A logged session is read-only; a correction is an amended copy with a reason\n• Track claims you submitted: denial reason, an appeal-by date that you set, days left, and what is outstanding\n• Share a PDF day sheet, export CSV, back up and restore. No account. Your records stay on your device.\n\nOnly a short client code is stored, never a name, date of birth or diagnosis. UnitMinute is arithmetic and records only. It is not billing, coding, clinical or legal advice and does not check claims against any payer's rules."
});
