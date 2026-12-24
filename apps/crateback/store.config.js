/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Not pushed to any store. Review contact name and phone come from env vars.
// App Privacy answers, entered by hand (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product Interaction)
// and Identifiers (Device ID), both for Analytics. No tracking. The release is always automatic after approval:
// apple-store-metadata.cjs sets automaticRelease to true for every app; it is repeated here so that it can be read.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'crateback',
  name: 'Crateback',
  free: true,
  automaticRelease: true,
  reminders: true,
  title: 'Crateback: Crate Tracker',
  subtitle: 'Returnable crates by customer',
  categories: ['BUSINESS', 'UTILITIES'],
  promoText:
    'Milk crates, bread trays, kegs: know whose door they are standing at and since when. Count at the door, send the slip, collect the oldest first.',
  keywords: [
    'returnable',
    'container',
    'delivery',
    'dairy',
    'bakery',
    'keg',
    'tray',
    'pallet',
    'wholesale',
    'round',
    'offline',
    'csv',
  ],
  tryIt:
    'tap Add crate type, name it "Milk crate" and tap Save type. Tap Add customer, name it "Corner Cafe" and tap Save customer. Tap Corner Cafe on the round: this is the door slip. Tap the Out box three times (a long press opens a number pad) and tap Book stop. The customer page opens with 3 crates held and an Undo button, and the app asks once whether to send reminders (either answer is fine). Tap New stop, tap the Back box once and book it: the customer now holds 2. Share slip beside Undo sends that one stop as text. The share symbol at the top opens the statement; Share statement opens the system share sheet. The box symbol on the round opens the Yard, and Settings has the CSV export, backup and restore.',
  purpose:
    'Crateback is a counting book for returnable containers. At each delivery the user counts the crates that went out and the crates that came back. The app keeps the balance per customer, shows how long the oldest crate has been out, and produces a plain-text statement of counts for a period.',
  audience:
    'owners and drivers of small wholesale rounds, such as dairies, bakeries, produce and drinks suppliers, who deliver in their own returnable crates.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Optional local notifications are requested only after the first booked stop, or when the user turns one on in Settings. The system review prompt may appear after repeat use.',
  regulated:
    "not applicable. Crateback counts containers. An optional value per crate type is a reference figure on the user's own screen; the app takes no payments and issues no invoices.",
  description:
    'At the loading bay: open Crateback and the round is in the order that matters, the customer with the oldest crates first. A stack of bars beside each name shows how much is standing there. Anyone past your waiting limit carries the number of days.\n\nAt the door: two boxes for each kind of crate. Out, back. One touch is one crate, a long press brings up a number pad, and "Same as last" repeats the previous delivery. Before you book, the slip tells you where it leaves the customer: holds 14, will hold 17. If they want it in writing, send that one stop as a text.\n\nWhen a crate is gone for good: count it as lost. It leaves the customer\'s balance and shows up in the yard, where every crate type is split into home, out and lost.\n\nWhen somebody disputes the number: open their docket. Each stop is there, and a voided one is struck through instead of erased. Send a statement for this month, last month or everything so far: what they held at the start, what moved, what they held at the end. Your private notes are left out.\n\nHow the waiting is counted: a returned crate is taken off the oldest delivery first. Fourteen out in November and six back leaves eight that have been out since November.\n\nGood to know before you install. The book lives on this one phone, with a backup file and a CSV for safe keeping, and it works in a cold store with no signal. Two drivers with two phones keep two books. You can note what a crate is worth to you, but Crateback handles no deposits or bills. It costs nothing and has no account and no advertising. Reminders are off until you say yes. The app sends us anonymous usage statistics (app opens, session length, feature counts, never your entries) unless you switch that off in Settings.',
});
