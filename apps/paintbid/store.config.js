/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "paintbid",
  "name": "PaintBid",
  "title": "PaintBid: Painting Quotes",
  "subtitle": "Room areas to a priced quote",
  free: true,
  locales: require('./store-locales.cjs'),
  purpose: "PaintBid is a quoting tool for house painters. The painter measures each room (length, width, height), the app works out the paintable wall and ceiling area with doors and windows deducted, prices it with the painter's own rates, and produces a numbered PDF quote to hand to the customer the same day. Everything is stored on the device.",
  audience: "solo house painters and small painting crews who quote jobs on site.",
  regulated: "not applicable. PaintBid only does arithmetic on the measurements and prices the painter types; it has no built-in rates or coverage figures. An acceptance record is a note of who agreed, when and how; it is not an electronic signature. The app gives no legal, tax or accounting advice, collects no payments, and includes no third-party protected material.",
  "categories": [
    "BUSINESS",
    "PRODUCTIVITY"
  ],
  "promoText": "Measure each room, deduct the openings, price it with your own rates and share a numbered PDF quote. Every figure shows its formula.",
  "keywords": [
    "painter",
    "painting",
    "quote",
    "estimate",
    "paint calculator",
    "room area",
    "bid",
    "contractor",
    "square feet"
  ],
  "tryIt": "tap Set up, enter a business name, then New quote and a customer name. Tap Add room, type a length, width and height, then Save room. Open Rates and paint, enter your own prices, and the total updates. Tap Share PDF to open the share sheet.",
  "description": "PaintBid turns room measurements into a priced painting quote you can hand over the same day.\n\n• Add each room by length, width and height. The paintable area is worked out for you, with doors and windows deducted\n• Switch walls, ceiling, trim, doors and windows on or off and set the coats for each\n• Price with your own rates per square foot or metre, per linear foot or metre, and per door or window, or price by labor hours\n• Enter your paint coverage and container price to see containers needed and a materials line with an optional markup\n• Optional discount and tax rate, with the formula for every figure one tap away\n• Quotes are numbered in order (PB-0001) and numbers are never reused, even if you delete a draft\n• A clear status for each quote: draft, sent, accepted, declined or void\n• Record how a customer accepted: name, date and method\n• Share a PDF quote, or text a short summary\n• Export CSV, back up and restore. No account. Your records stay on your device.\n\nPaintBid is free. It does arithmetic on the measurements and prices you enter and has no built-in rates or coverage figures. An acceptance record is a note of who agreed, when and how; it is not an electronic signature, and PaintBid gives no legal, tax or accounting advice."
});
