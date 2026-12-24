/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Not pushed to any store. Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'shelfdue',
  name: 'Shelfdue',
  free: true,
  reminders: true,
  title: 'Shelfdue: Shelf Expiry Tracker',
  subtitle: 'Date checks and markdown log',
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  promoText:
    'Log each batch with its date and count. See what to mark down and what to pull, shelf by shelf.',
  keywords: [
    'grocery',
    'date',
    'check',
    'expiry',
    'markdown',
    'batch',
    'shop',
    'deli',
    'waste',
    'shelf',
    'offline',
    'csv',
  ],
  tryIt:
    'tap Set up shop, tap New section and save "Dairy", then tap New product, name it "Milk", choose 3 days, type a price such as 1.20 and save. Go back to the Walk tab, tap Add batch, choose Milk and type tomorrow\'s date as four digits (day then month, or month then day on a device set to the United States); the full date and weekday are read back. Set 6 units and tap Save batch. Go back: the Walk tab lists the batch under Dairy as a final markdown. Open it, tap Mark down, choose a per cent, set 4 units left and save: the batch now carries its sticker. Tap Pull, leave 4 and tap Pull 4: the batch is closed and the app asks once whether to allow its notes (either answer is fine). The Losses tab then shows 4 units and their value pulled this month, with the batch listed under Closed this month, where the pull can be undone.',
  purpose:
    'Shelfdue is a date-check log for small food shops. The user logs each batch on the shelf with the date printed on the pack and a count. Each morning the app lists, shelf by shelf, which batches are due a markdown and which are past their date, and it keeps a record of every markdown and every unit pulled.',
  audience:
    'owners and staff of small grocery shops, corner shops, delis and farm shops who check dates by hand.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Optional local notifications are requested only after the first batch is closed, or when the user turns one on in Settings. The system review prompt may appear after repeat use.',
  regulated:
    "not applicable. Shelfdue does date arithmetic on dates the user types and keeps the shop's own notes. It is not a food-safety, HACCP or stock-control system, does not decide whether food is safe to sell, and says so in Settings.",
  description:
    "Which batches need a markdown today, and which must come off the shelf? Shelfdue keeps that for a small grocery, corner shop, deli or farm shop.\n\nAdd a batch: pick the product, type the date from the pack as four digits and enter the count. The year is worked out. Each product has its own number of days before the date when the first markdown is due. The final markdown is due in the last quarter of that time, and no later than the day before the date. A batch past its date is listed to pull.\n\n• Walk: today's jobs by shelf section, in walking order.\n• On each batch: mark down, keep the price, mark sold out or pull.\n• Shelf: every open batch in date order, with a six-week chart of units.\n• Losses: units and value pulled each month, markdowns given (upper bound), and the products you keep pulling.\n• CSV export of batches and actions, and a backup file you can save and restore.\n• Optional notifications about your own log, at most one a day.\n• Free. No ads, account or purchases. What you enter stays on your device. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default; turn them off in Settings. They never include what you enter.\n\nShelfdue is your shop's own notebook. It is not a food-safety, HACCP or stock-control system and does not decide whether food is safe to sell. Dates are what you typed from the pack.",
});
