/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "sololedger",
  "name": "SoloLedger",
  "title": "SoloLedger: Income & Expenses",
  "subtitle": "Cash book with your tax rates",
  free: true,
  purpose: "SoloLedger is a cash book kept on one phone by a sole trader or freelancer. The user adds each income and expense line with an amount, a category and one of the tax rates they typed themselves; the app works out net, tax and gross per line in whole cents, shows the current quarter's totals at the top, and lets the user close a quarter, void a line with a reason, share a quarter PDF and export a CSV. Everything is stored on the device.",
  audience: "sole traders and freelancers (tutors, cleaners, market sellers, small online shops) who keep their own income and expense records.",
  regulated: "not applicable. SoloLedger only does arithmetic on the amounts and rates the user types; it ships no tax rates, gives no tax or accounting advice, files nothing and sends nothing to any tax authority, and includes no third-party protected material.",
  locales: require('./store-locales.cjs'),
  "categories": [
    "BUSINESS",
    "FINANCE"
  ],
  "promoText": "A cash book on one paper tape. Add income and expenses, use the tax rates you set, and see each quarter's running position. Open CSV export. No account.",
  "keywords": [
    "cash book",
    "sole trader",
    "freelancer",
    "income",
    "expenses",
    "quarter",
    "bookkeeping",
    "self employed"
  ],
  "tryIt": "finish setup (currency, quarter start month, optional tax rate), then tap Add entry. Type an amount on the keypad, add a description, pick a category and a tax rate, and save. The pinned quarter figures update. Open the calendar icon for the quarter totals, PDF and Close quarter, and Settings for CSV export and backup.",
  "description": "SoloLedger is a cash book for sole traders and freelancers: tutors, cleaners, market sellers and small online shops.\n\n• One continuous paper tape: date, description, category, amount and a running balance on every line\n• This quarter's income, expenses and tax position pinned at the top, so you read them the moment you open the app\n• A keypad for fast amounts, then a category, a tax rate and a date\n• Tax rates are yours: you name them and type the percent. No rates come with the app, and 0 is always available\n• Amounts can include tax or exclude it. Tax is rounded once per line and the working is shown\n• Quarter totals: income and expenses net of tax, tax collected, tax paid, and collected minus paid for your records\n• Calendar quarters or a year start month of your choice. A perforated tear line with subtotals closes each quarter\n• Close a quarter when you are done with it. Its lines become read-only; corrections are new adjusting lines that point at the original. Reopening needs a reason and is recorded\n• Void a line with a reason: it stays on the tape, struck through, and leaves the totals\n• Share a quarter summary as a PDF, export every entry as CSV, back up and restore. No account. Your records stay on your device.\n\nSoloLedger is a record keeper. It does the arithmetic on the figures and rates you enter, in whole cents. It is not tax or accounting advice, and nothing is filed or sent to any tax authority."
});
