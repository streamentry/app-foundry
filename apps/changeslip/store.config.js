/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "changeslip",
  "name": "ChangeSlip",
  "title": "ChangeSlip: Change Order Log",
  "subtitle": "Contractor approvals & PDFs",
  free: true,
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  "promoText": "Write each change as a numbered slip, record who approved it, and keep the revised contract sum current to the cent. Share any slip as a PDF.",
  "keywords": [
    "construction",
    "contract",
    "builder",
    "remodel",
    "extra",
    "work",
    "estimate",
    "ledger",
    "project",
    "job",
    "co",
    "revision"
  ],
  "tryIt": "tap Add your first project, enter a name and an original contract amount, then tap New change order, add a line item and save. Open the slip, tap Mark as sent, then Record approval. The project's revised contract sum updates and Share PDF opens the share sheet.",
  "description": "ChangeSlip keeps every change to a job written down: a numbered change order, the line items, the approval record, and the revised contract sum.\n\n• Each project shows its revised contract sum: the original contract plus the approved change orders\n• Change orders are numbered in order for each project (CO-001, CO-002 and so on) and numbers are never reused, even if you delete a draft\n• Line items with quantity, unit and price, optional tax, credits, and the time impact in days\n• A clear status for every slip: draft, sent, approved, rejected or void\n• An approval record with the approver's name, date and method, so you can see who agreed and how\n• Sent, approved, rejected and void slips are locked; corrections are a new change order\n• Share a single change order or the whole project ledger as a PDF\n• Export CSV, back up and restore. No account. Your records stay on your device.\n\nChangeSlip is a record keeper. It does the arithmetic on what you enter, in whole cents. An approval record notes who agreed, when and how; it is not an electronic signature, and ChangeSlip gives no legal, tax or accounting advice.",
  "purpose": "ChangeSlip writes down every change to a construction job as a numbered change order with line items and an approval record, and keeps the revised contract sum. It stops contractors losing money on extra work agreed verbally on site.",
  "audience": "small general contractors and trades.",
  "regulated": "not applicable. An approval in ChangeSlip is a note of who agreed, when and how; it is not an electronic signature or legal advice.",
});
