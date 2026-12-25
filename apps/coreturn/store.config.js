/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require(). */
// Coreturn's App Store listing (en-US). A draft: nothing has been sent to a store, and no screen has been compared with it.
// App Privacy is entered by hand (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product Interaction) and
// Identifiers (Device ID), purpose Analytics. Data Used to Track You: none.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'coreturn',
  name: 'Coreturn',
  free: true,
  reminders: true,
  // Goes live by itself once approved (owner, 2026-12-23).
  automaticRelease: true,
  title: 'Coreturn: Core Return Tracker',
  subtitle: 'Core charges, windows, credits',
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  promoText:
    'Every old alternator in the van is a deposit you already paid. See how much is out, which window ends next, and which credit never showed up.',
  keywords: [
    'auto parts',
    'mechanic',
    'deposit',
    'alternator',
    'garage',
    'receipt',
    'supplier',
    'refund',
    'offline',
    'csv',
  ],
  tryIt:
    'tap Log core. Under Supplier type "Eastgate Parts" and pick 30 days. Pick Alternator, type 45 as the core charge and tap Save tag. The board shows $45.00 still out. A question about nudges appears above the tag; either answer is fine. Tap In the van on the tag, then Drop-off at the foot, then Hand over 1, then Handed over. Go back to the board: the core now waits under Awaiting credit, and the $45.00 is still counted, because no credit was seen. Pick that bin, tap Credited, change the sum to 40 and tap Save credit. The core leaves the board. The box symbol at the top opens the closed cores with $40.00 credited and $5.00 short. The gear opens Settings with backup, restore, CSV export and the nudges.',
  purpose:
    'Coreturn keeps track of core charges, the deposits that parts suppliers refund when an old part is returned in time. It shows how much money is still out, which return windows end soon, what is in the van for which supplier, and which credits have not been entered yet.',
  audience: 'mobile mechanics and owners of small repair shops who have no shop-management system.',
  services:
    'One: our own server for the statistics described in the next sentences. What the user writes on a tag is never sent there. There is no sign-in, no advertising, no AI service and no payment processor. Nudges are local notifications, scheduled by the device. The question about them appears on the board after the first core is logged, or when one is switched on in Settings; each kind has its own switch. After several finished tasks on different days the system may show its rating prompt on the board.',
  regulated:
    'not applicable. The app adds up sums the user types in. It moves no money, gives no tax or legal advice, and names no real supplier.',
  description:
    'You bought a remanufactured starter. Forty-five dollars of the price was the core charge, and you get it back when the old starter goes back. If it goes back in time. If somebody remembers to credit it.\n\nCoreturn hangs a tag on every old part and follows the money until you have seen it.\n\nON THE BOARD\nOne figure at the top: what is still out on cores. Under it a bar, and the part of it that is at risk wears hazard stripes. At risk means that the return window ends within a few days, or has ended.\n\nTHREE BINS\nOn the job: the old part is still on the car.\nIn the van: it is off and needs a ride. Drop-off sorts the van by supplier, tightest window first.\nAwaiting credit: it is back, the money is not. A core stays here until you enter the credit. If less came back than you paid, the difference is kept.\n\nAT THE COUNTER\nOpen the supplier and turn the phone around: a plain statement of the returned cores still waiting for a credit, each with its day, receipt number and sum, and of credits that came up short. Or send it as text. Vehicles, jobs and notes are left out.\n\nWHEN A CORE IS GONE\nWindow missed, core refused, part kept: close it as lost with the reason. At the end of the year you see what came back, what came up short and what was lost, for each supplier.\n\nWHAT IT DOES NOT DO\nIt does not know core prices or supplier policies. You enter the charge and the window from your receipt. No receipt photos, no barcode scanning, no sync between phones, no invoices, no bookkeeping.\n\nYOUR RECORDS\nThey stay on your phone and need no signal. Make a backup file, restore it on another phone, or take everything out as CSV. There is no account, no advertising and nothing to buy.\n\nNudges are off until you say yes. The app sends anonymous usage statistics (app opens, session length and feature counts, never what you enter) to our own server. The switch is in Settings.',
});
