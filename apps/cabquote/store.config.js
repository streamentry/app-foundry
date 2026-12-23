/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "cabquote",
  "name": "CabQuote",
  "title": "CabQuote: Quotes & Invoices",
  "subtitle": "Quote, deposit, then invoice",
  free: true,
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  "promoText": "Quote from your own price book, record a deposit, then make one numbered invoice from the accepted quote. The pinned total matches your lines to the cent.",
  "keywords": [
    "quote",
    "estimate",
    "invoice",
    "plumber",
    "electrician",
    "hvac",
    "handyman",
    "contractor",
    "price book",
    "deposit"
  ],
  "tryIt": "tap Set up your business details, then New quote. Type a customer name, create the quote, open the Price book from Home to add starter names or items, then add lines. Tap Send quote, Share PDF, then Record acceptance and Make invoice. Record deposit and Record payment change the invoice balance.",
  "description": "CabQuote is a quote and invoice tool for people who work from a truck: plumbers, electricians, HVAC techs and handymen.\n\n• Build a quote from your own price book with one tap per line, or add a free-text line\n• Quantity, unit, unit price and a labor, parts or fee kind on every line, with the arithmetic shown\n• A pinned total that always matches the line items to the cent\n• Optional discount and an optional tax rate that you enter. There are no default rates\n• Send the quote as a PDF from the share sheet, or text a summary to the customer\n• Record when the customer accepted: name, date and how. Accepted quotes are locked; a change is a new quote\n• Record a deposit you received, then make one numbered invoice from the accepted quote\n• Invoice numbers are never reused, and a void invoice keeps its number\n• A visit timer that writes a labor line in whole minutes after you confirm them\n• Export CSV, back up and restore. No account. Your records stay on your device.\n\nCabQuote is a record keeper. It does the arithmetic on what you enter, in whole cents. Deposits and payments are records you enter; the app does not collect or move money. An acceptance record is a note of what the customer said, not an electronic signature. CabQuote gives no legal, tax or accounting advice.",
  "purpose": "CabQuote creates quotes and invoices from a phone: line items from a price book, a PDF to share with the customer, recorded acceptance, deposits and payments. It replaces paper invoice pads and evening office work.",
  "audience": "owner-operator tradespeople such as plumbers, electricians, HVAC technicians and handymen.",
});
