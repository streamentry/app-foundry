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
  "description": "UnitMinute is a session timer for therapists in small or solo practices. It times each service you give, then shows the unit arithmetic with every step.\n\n• One dial: the ring fills in 15-minute laps with a tick at the 8-minute mark, and the centre shows timed minutes over units\n• Tap a service to start timing it, tap another to switch, pause or finish. The start time is saved, so the timer survives a restart\n• Your own service codes, timed or untimed. The app ships no code list\n• The Medicare 8-minute rule arithmetic, as published in the CMS Medicare Claims Processing Manual, Pub. 100-04, Ch. 5, section 20.2, with each step as a line of arithmetic. When remainders tie, you choose. Your payer may differ\n• Confirm minutes before logging. A logged session is read-only; a correction is an amended copy with a reason\n• Track claims you submitted: denial reason, an appeal-by date that you set, days left, and what is outstanding\n• Share a PDF day sheet, export CSV, back up and restore. No account. Your records stay on your device.\n\nOnly a short client code is stored, never a name, date of birth or diagnosis. UnitMinute is arithmetic and records only. It is not billing, coding, clinical or legal advice and does not check claims against any payer's rules.",
  "purpose": "UnitMinute times each treatment service in a therapy session and shows the timed-minute and unit arithmetic step by step, so a therapist can document time accurately between patients.",
  "audience": "physical, occupational and speech therapists in small or solo practices.",
  "regulated": "not applicable. UnitMinute only times and adds minutes the therapist records. It gives no billing, coding or compliance advice, does not submit claims or connect to any payer or health record, and identifies clients by a code, never a name, date of birth or diagnosis.",
});
