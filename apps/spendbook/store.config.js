/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');
const locales = require('./store-locales.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'spendbook',
  name: 'Spendbook',
  free: true,
  locales,
  releaseNotes:
    '• Repeat a recent expense with one tap on New expense\n• See this month against last month, through the same day\n• Undo deleting an expense, or all expenses, for 10 seconds\n• The category breakdown reflows for large text, and VoiceOver confirms each save',
  title: 'Expense Tracker: Spendbook',
  subtitle: 'Budget log that works offline',
  categories: ['FINANCE', 'PRODUCTIVITY'],
  promoText: 'Log what you spend in a few taps, see where the month is going, and stay inside a budget. Works fully offline. No ads, no account, no bank login.',
  keywords: ['expense', 'tracker', 'budget', 'spending', 'money', 'finance', 'bills', 'cash', 'daily', 'csv', 'offline', 'personal'],
  tryIt: 'tap Add expense, type an amount, choose a category and tap Save. The home screen shows the month total, a category breakdown and the expenses by day; tap an expense to edit or delete it. Settings sets a monthly budget and currency, and exports a CSV.',
  purpose:
    'Spendbook is a personal expense tracker. The user records each expense with an amount, category, date and optional note; the app totals the month, compares it with an optional monthly budget and shows spending by category. Expenses are stored only on the device.',
  audience: 'adults and teenagers who want to see where their money goes, including people who prefer not to link a bank account or who have no reliable internet connection.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, bank connection or payment processor, and the app uses no notifications. Export CSV sends text through the system share sheet only when the user taps it. The Privacy and Support links in Settings open in Safari.',
  regulated: 'not applicable. Spendbook is a record-keeping tool. It gives no financial, tax, investment or legal advice and does not move or hold money.',
  description:
    "Spendbook is a simple, private expense tracker.\n\nTap Add expense, type the amount, pick a category and save. The home screen shows how much you have spent this month, how it splits across categories, and every expense by day. Set a monthly budget and see at a glance how much is left.\n\n• Add an expense in a few taps: amount, category, date, optional note\n• Repeat a recent expense with one tap\n• This month's total, a category breakdown and a daily average\n• This month against last month, through the same day\n• An optional monthly budget with a clear status: left, close or over\n• Go back through earlier months\n• Nine currencies, with amounts kept as exact whole cents\n• Export everything as CSV, to share or open in a spreadsheet\n• Edit or delete any expense, and undo a delete for 10 seconds\n• Light and dark appearance, large tap targets and VoiceOver labels\n• No ads, account or bank login. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nYour expenses stay on your phone. Spendbook is a record-keeping tool, not financial advice. The app is in English. It is free.",
});
