/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Not pushed to any store. Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'hatchpar',
  name: 'Hatchpar',
  free: true,
  reminders: true,
  title: 'Hatchpar: Food Truck Prep List',
  subtitle: 'How much to make tomorrow',
  categories: ['BUSINESS', 'FOOD_AND_DRINK'],
  promoText: 'A prep list that works out how much to make from your own days, including the days something ran out.',
  keywords: ['par', 'kitchen', 'market', 'stall', 'catering', 'leftovers', 'waste', 'sold', 'out', 'offline', 'batch', 'chef'],
  tryIt:
    'tap Add item, type "Chili", choose kg, batches of 2.5, guess 6 per 100 customers, leftovers 1 day, Save. Tap Plan a day, name the pitch "Dock", enter 100 customers and tap Make list: it asks for 7.5 kg. Tap the pan to tick it, then Close day. Enter 110 customers, choose "Ran out", set 2:00 pm and close. Plan tomorrow: the list now asks for 12.5 kg, because the last hour is counted as demand too.',
  purpose:
    'Hatchpar works out how much food to prepare for a service. It learns the amount of each item customers take per 100 customers at each location, counts what is left over, and estimates demand for days when an item ran out.',
  audience: 'owners and cooks of food trucks, market stalls and small caterers.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Optional local notifications are requested only when the user turns them on. The system review prompt may appear after repeat use.',
  regulated: 'not applicable. Hatchpar does arithmetic on amounts the user types. It gives no food safety advice; the user decides how long leftovers may be used.',
  description:
    'How much should you make for tomorrow? Hatchpar works it out from your own days.\n\nPlan a day with a pitch and the customers you expect. Every item on your menu becomes a pan that shows what is on hand and what is still to make, rounded up to your batch size. Tick pans as you go.\n\nWhen the day ends, note what was left and what ran out, and when. An item that was gone by one o\'clock was wanted by the afternoon too, so Hatchpar counts that in the next list. A simple average of what you used would leave you short again.\n\n• Learns per pitch, so the market and the brewery get different lists.\n• Carries kept leftovers into the next day, within the limit you set.\n• Shows why it suggests each amount. Change any number.\n• See what you threw away in the last 30 days.\n• Share the list as text, export CSV, save and restore a backup.\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nEstimates assume customers arrive evenly through the service. Hatchpar gives no food safety advice. It is free.',
});
