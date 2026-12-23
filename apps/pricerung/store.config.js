/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Not pushed to any store. Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'pricerung',
  name: 'Pricerung',
  free: true,
  reminders: true,
  title: 'Pricerung: Supplier Prices',
  subtitle: 'Compare case costs per pound',
  categories: ['BUSINESS', 'FOOD_AND_DRINK'],
  promoText: 'Type the pack as the invoice prints it and see which supplier is cheaper for the amount you need.',
  keywords: ['restaurant', 'unit', 'food', 'kitchen', 'chef', 'cafe', 'yield', 'order', 'offline', 'wholesale', 'vendor'],
  tryIt:
    'tap Add item, type "Chicken thighs" and Save. Tap Add price and enter supplier "North", pack "40 lb", case price 76. Add a second price: "South", "10 lb", 22. The ladder shows North as the lowest per pound. Type 12 in "Needed this order" and choose "For 12 lb": South is now the lowest because it needs only two small cases.',
  purpose:
    'Pricerung is a price book for people who buy food and supplies by the case. It converts different pack sizes to one unit, allows for the share that is usable after trim, and rounds to whole cases for the amount needed.',
  audience: 'owner-operators, chefs and buyers at small restaurants, cafes, caterers and food trucks.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Optional local notifications are requested only when the user turns them on. The system review prompt may appear after repeat use.',
  regulated: 'not applicable. Pricerung does arithmetic on prices the user types. It does not place orders or take payments.',
  description:
    'Pricerung is a price book for people who buy by the case.\n\nType the pack the way the invoice prints it, like 6/5 lb, and the case price. Pricerung shows the cost per usable pound, kilo, gallon, litre or piece, with your suppliers on a ladder drawn to scale.\n\n• Set the amount you need and compare whole cases. The cheapest per pound is not always the cheapest order.\n• Set the share that is usable after trim.\n• See when a price rose, a case shrank or a price is too old to trust.\n• Build an order split by lowest cost and compare it with buying everything from one supplier.\n• Share an order as text, export CSV, save and restore a backup.\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nTotals are before tax, delivery and order minimums. Pricerung is free.',
});
