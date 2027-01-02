/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Not pushed to any store. Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'furrowlot',
  name: 'Furrowlot',
  free: true,
  locales: require('./store-locales.cjs'),
  reminders: true,
  title: 'Furrowlot: Farm Harvest Log',
  subtitle: 'Market garden crop tracker',
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  promoText:
    'Weigh each crate at the wash table, know which bed it came from, and see where every lot went.',
  // Apple also indexes the title and subtitle (farm, harvest, log, market, garden, crop, tracker): add only new words.
  keywords: [
    'yield',
    'record',
    'journal',
    'csa',
    'vegetable',
    'produce',
    'grower',
    'weigh',
    'crate',
    'bed',
    'lot',
    'scale',
    'tare',
    'trace',
    'offline',
    'csv',
  ],
  releaseNotes:
    '• The screens now follow your phone’s language, in 34 languages.\n• Weigh crates into earlier days, a week at a time, so records kept on paper go into the right lot.\n• Tap a lot code to show it large, easy to copy onto a crate.\n• Records shows how long ago you last made a copy of the log.\n• VoiceOver reads the lot code after each save, and Settings says when the phone has turned notifications off.',
  tryIt:
    'the app starts in pounds and feet on a device set to the United States and in kilograms and metres elsewhere; the steps work in either. Tap Set up, add a bed "North 1" of length 30, a crop "Carrots" (code CAR), a container "Crate" with an empty weight of 1.8 and a destination "Market". Go back, tap Weigh crate (Carrots, North 1 and one Crate are already chosen), type 13 and tap Save crate: the net is 11.2 and the bar shows the lot code to write on the crate. Go back and open the lot, tap Send, choose Market and tap Send: the lot is marked All sent. Tap the magnifying glass on Today and type CAR to find the lot again by its code. The Field tab draws the bed to scale with its weight per length.',
  purpose:
    'Furrowlot is a harvest log for small vegetable farms. The grower types what the scale shows; the app subtracts the weight of the crates, files the crate under the lot of its crop and harvest day, and records where each part of a lot was sent.',
  audience:
    'market gardeners and small vegetable growers who sell at markets, through box schemes or to restaurants.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Optional local notifications are requested only after the first lot is fully sent, or when the user turns one on in Settings. The system review prompt may appear after repeat use.',
  regulated:
    "not applicable. Furrowlot does arithmetic on weights the user types and keeps the user's own notes. It is not a certified traceability, food-safety or organic record system and says so in Settings.",
  description:
    "What did each crate weigh, which bed did it come from, and where did it go? Furrowlot keeps that for a small vegetable farm, at the wash table, without a signal.\n\nType what the scale shows on large keys made for wet hands. Furrowlot takes off the weight of the crates and shows the net before you save. The next crate keeps the same crop and bed, so only the number changes.\n\nEvery crate joins a lot: one crop, one harvest day, with a short code such as CAR-0715 to write on the crate. Open a lot to see its beds, its crates and where each part went: a market, a box scheme, a kitchen, a neighbour or the compost heap. A lot cannot send more than it weighs.\n\n• The field from above: each bed is a strip drawn to its length, filled by its weight per metre or foot this season.\n• Season totals by crop and by where it went, with the share culled.\n• Kilograms or pounds, metres or feet.\n• Export the harvest and sent records as CSV, save and restore a backup. All free.\n• Optional notes about your own log: a lot left waiting, a bed gone quiet, the week's weight. At most one a day.\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nFurrowlot is your own notebook. It is not a certified traceability or food-safety record. It is free. The screens follow your phone’s language, in 34 languages.",
});
