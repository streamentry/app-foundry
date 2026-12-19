/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');
const locales = require('./store-locales.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "borderbook",
  "name": "BorderBook",
  "title": "BorderBook: Day Counter",
  "subtitle": "Days per place, your rules",
  free: true,
  locales,
  "categories": [
    "TRAVEL",
    "PRODUCTIVITY"
  ],
  "promoText": "Type your trips, set your own limits, and see days used and days left for each rule. Preview a planned trip before you book. Stays on your device.",
  "keywords": [
    "day counter",
    "travel days",
    "trip log",
    "days abroad",
    "nomad",
    "expat",
    "rolling window",
    "balance log",
    "planner"
  ],
  "tryIt": "tap Add a rule, name it, choose a place, enter a limit and a window, then Save rule. Back on Home tap Add trip, choose a place and dates, and Save trip. The rule's gauge shows days used and days left. Plan, then Add a planned trip, previews it against each rule.",
  "description": "BorderBook counts the days you spend in each place, against limits that you set.\n\n• Type each trip: a place, an entry date and an exit date. A trip you are still on counts through today\n• Add your own rules: one or more places, a limit in days, and a rolling, calendar-year or fixed window\n• Choose which travel days count for each rule: both, arrival only, departure only or neither\n• A gauge for each rule shows days used, days left and a status word: within, near limit, at limit or over\n• See how many days in a row you could spend there from today before your own limit is passed\n• A year band shows one cell per day with a pattern and a two-letter code for each place\n• Plan a trip and see each rule's peak days and the first date it would go over, before anything is saved as taken\n• Keep a log of foreign account balances by nickname, with the highest balance in each year, converted with exchange rates you enter and compared with a threshold you enter\n• Share a PDF year summary or a CSV, back up and restore. No account. No location access. Your records stay on your device.\n\nBorderBook ships no limits, thresholds or rates: every figure is one you enter, labelled \"you set this\". Your own counts. Not tax, residency or immigration advice."
});
