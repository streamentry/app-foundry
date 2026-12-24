/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require(). */
// Skeinlot's App Store listing (en-US). Not sent to any store. The review contact comes from ASC_REVIEW_* variables.
// App Privacy form, filled in by hand (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product Interaction)
// and Identifiers (Device ID), purpose Analytics. Data Used to Track You: none.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'skeinlot',
  name: 'Skeinlot',
  free: true,
  reminders: true,
  // Goes live by itself after approval. The shared script sets this for every app; it is stated here to be readable.
  automaticRelease: true,
  title: 'Skeinlot: Yarn Stash Tracker',
  subtitle: 'Dye lots, holds, what to buy',
  categories: ['LIFESTYLE', 'UTILITIES'],
  promoText:
    'Six skeins for a cardigan, but are they all one dye lot? Ask your stash before you cast on. Skeinlot names the lot, or tells you how many more to buy.',
  keywords: [
    'knitting',
    'crochet',
    'skein',
    'wool',
    'planner',
    'inventory',
    'organizer',
    'project',
    'dyelot',
    'offline',
    'csv',
  ],
  tryIt:
    'tap Add yarn, name it "Fell Merino", type 5120 under Dye lot, touch the seventh skein and tap Save yarn. The yarn page shows 7 skeins free. Go back, tap Projects, then New project, name it "Cardigan" and tap Save project. Tap Add yarn, choose Fell Merino, touch the sixth skein and tap Save amount. The project now answers "One lot covers it: 5120". Tap Hold: a stitched line appears under six skeins, and the page offers nudges (either answer is fine). Tap Use yarn, then Save: one skein leaves the shelf. Tap the pencil beside Fell Merino, touch the eighth skein and tap Save amount: the answer changes to "Short 1 in lot 5120", and To buy on the front page lists it. The gear on the front page opens Settings: backups, the yarn list as CSV, nudges, meters or yards, and a sample stash.',
  purpose:
    'Skeinlot keeps track of a yarn stash by dye lot and tells the owner whether a single lot covers a project. Skeins can be held for a project, so the same skeins are not planned twice, and what is missing is put on a shopping list in whole skeins.',
  audience: 'people who knit or crochet and own more yarn than they can remember.',
  services:
    'One, and it is our own: a small server that counts how many installs are in use. What it receives is described in the next sentences. Yarn, projects and notes are not part of it. The app has no sign-in, shows no ads, sells nothing and calls no AI or other third-party service. Nudges are timed by the device itself. The question about them appears on a project page once yarn is held there, or when a nudge is switched on in Settings, and each kind has its own switch. After several finished tasks on different days the system may show its rating prompt on the front page.',
  regulated: 'not applicable. The app counts yarn. The yarn names in its sample stash are made up.',
  description:
    'You own seven skeins of that green. Four are from one dye lot, three from another, and the sleeve will show it.\n\nSkeinlot keeps your stash the way yarn is really bought: by the lot. Give a project its yarn and read the answer.\n\n"One lot covers it: 5120."\nHold it, and those skeins are spoken for. Each held skein gets a stitched line under it, and only the rest counts as free.\n\n"Short 1.5 in lot 5120. Buy 2 of 5120, or 9 from one new lot."\nBoth ways out, in whole skeins, before you are standing in the shop.\n\n"Enough only if you mix lots."\nFine for stripes. You decide, and Skeinlot remembers.\n\nWHAT ELSE IT DOES\nDraws every lot skein by skein, in a shade you choose. Touch the fourth skein to say four; halves and tenths have their own buttons.\nRemembers which lot a project was begun in, also when nothing is held any more.\nTurns everything that is missing into one list to send as text or CSV. Skeins that cover an older project are not counted again for a newer one.\nFinds a yarn by name, color, dye lot or place.\nCounts in meters or yards.\nSends a nudge now and then, if you want one: yarn put by for a cardigan nobody has touched in a month, a last bit of sock yarn.\n\nWHAT IT DOES NOT DO\nNo barcode or label scanning, no Ravelry import, no photos, no row counter, and no sync between devices. You type a yarn in once, from its label.\n\nYOUR STASH\nIt is stored on your device and works without a signal. Make a backup file whenever you like, open it on another phone, or take your yarn list out as CSV. There is no account, no advertising and nothing to buy.\n\nOne thing does reach us: anonymous usage statistics, which are app opens, session length and feature counts. They go to our own server, are not linked to you and never include what you enter. The switch is in Settings.',
});
