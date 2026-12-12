/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'bidwalk',
  name: 'BidWalk',
  title: 'BidWalk: Remodel Estimates',
  subtitle: 'Room-by-room bids, allowances',
  free: true,
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  promoText: 'Walk the house and price it room by room. Track client selections against allowances, see every total to the cent, and share the bid as a PDF.',
  keywords: ['remodel', 'estimate', 'bid', 'contractor', 'allowance', 'construction', 'quote', 'renovation', 'selections'],
  tryIt: 'tap New bid, enter a title and save, then Add room, pick Kitchen and save. Open the room, tap Add line, enter a description, quantity and unit cost, and turn on Allowance. Tap Record choice and enter a price above the allowance: the gauge reads "Over by" the difference. Back on the bid, tap Present bid, then Record acceptance. Share PDF opens the share sheet.',
  description: 'BidWalk is a remodel estimate you build by walking the house: a card for each room, a price for each line, and a gauge for every allowance.\n\n• A bid is a list of rooms in walk order. Reorder them with the move buttons\n• Each room has lines with a category, quantity, unit and unit cost, and a subtotal worked out to the cent\n• Mark a line as an allowance, then record what the client chose and its actual price. The gauge says in words whether it is within the allowance or over by how much\n• Add your own markup, contingency and tax rates. There are no default rates. Tap any total to see its formula\n• Track each bid as draft, presented, accepted, declined or void. An accepted bid is final\n• Acceptance is a record of who said yes, when and how\n• Share the bid or a selections sheet as a PDF. Export CSV, back up and restore\n• No account. Your records stay on your device\n\nBidWalk is a record keeper. It does the arithmetic on what you enter, in whole cents. An acceptance record is a note of who agreed, when and how. It is not an electronic signature, and BidWalk gives no legal, tax or licensing advice.',
  purpose: 'BidWalk builds a remodel estimate room by room while walking a house with the client, and tracks client selections against allowances to the cent, then shares the bid as a PDF. It replaces notepad estimates and spreadsheets typed up later.',
  audience: 'small residential remodeling contractors.',
});
