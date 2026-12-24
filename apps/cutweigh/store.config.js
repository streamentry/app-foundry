/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata reads this file with require(). */
// Cutweigh's App Store listing, English only. It has not been sent anywhere, and there is no store record yet.
// App Privacy answers, entered by hand (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product Interaction) and
// Identifiers (Device ID), purpose Analytics. Data Used to Track You: none. Data Linked to You: none.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

const description = `Ten kilos of shoulder came in for 80.00. What does a kilo of roast really cost you? Not 8.00.

Cutweigh is a cutting-test book for the block. Weigh the piece once, weigh what leaves it, and read the cost of every cut.

THE TICKET HAS TO BALANCE
A test is one ticket. Its last line is always the weight still on the block, and it falls with every cut you weigh. If a weight was missed or typed wrong, you see it while the piece is still in front of you. When you close the ticket, what is left goes down as loss.

ONE BAR, THE WHOLE PIECE
A bar across the screen stands for the weight that came in. Cuts are solid, by-products are striped, waste is lined, and the empty end is what you have not weighed yet.

COST PER CUT, TWO WAYS
By weight: the bones and trim are taken off the cost, and the rest is spread over the cuts. In the example, 7 kg of cuts and 1.5 kg of bone at 2.00 make it 11.00 per kilo.
By value: each part carries cost in step with what it sells for.
Either way you see the break-even price, the margin at your shelf price, and which cuts sell for less than they cost. Set the margin you want and read the price it takes.

THE NEXT DELIVERY
Use a closed test again: type the new weight and cost, and get the weight to expect from each cut and its new break-even price. The parts add up to the gram.

ONE ITEM OVER TIME
Yield and cost of every test of the same item, supplier by supplier, with the change since last time.

MADE FOR WET HANDS
Tap a name, type the weight, tap Next. The keys are large, the pad stays up, and your own names come first. Kilograms or pounds, any currency sign.

WHAT IT LEAVES TO YOU
Cutweigh suggests no yields: every figure comes from your scale. It does not connect to a scale, print labels, handle tax or say anything about food safety.

YOUR BOOK
Tests are stored on your device and the app works without a signal. Share a ticket as text, take all tests out as CSV, make a backup and open it on another phone. No account, no advertising, nothing to buy.

We receive anonymous usage statistics: app opens, session length and feature counts. They go to our own server, are not linked to you and never include what you enter. You can turn them off in Settings.`;

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'cutweigh',
  name: 'Cutweigh',
  // A working name. It has not been cleared.
  title: 'Cutweigh: Meat Yield Test',
  subtitle: 'What each cut really costs',
  categories: ['BUSINESS', 'UTILITIES'],
  free: true,
  reminders: true,
  automaticRelease: true,
  promoText:
    'Weigh the piece, weigh the cuts, and the ticket tells you what is still on the block, what each cut costs and which price is too low.',
  keywords: [
    'butcher',
    'cutting',
    'calculator',
    'carcass',
    'primal',
    'margin',
    'trim',
    'break even',
    'beef',
    'pork',
    'lamb',
    'offline',
  ],
  description,
  purpose:
    'Cutweigh records a butcher’s cutting test: the weight and cost of a piece of meat, and the weight and shelf price of every cut, by-product and waste that comes from it. From those numbers it works out yield, cost per cut, break-even price and margin.',
  audience: 'independent butchers, farm-shop meat counters and small meat processors.',
  tryIt:
    'tap New test, type Lamb shoulder, weight 10 and cost 80, then tap Start weighing. Tap Loin, type 7, tap Next. Tap Bone, type 1.5, tap Next. The page shows 1.5 still on the block. Go back to the front page and tap the ticket. It shows a yield so far of 70.0%, because Bone has no price yet. Tap Close ticket and confirm: 1.5 goes down as loss, and the page asks once whether nudges are wanted (either answer is fine). Tap See costs, then Set prices: type 14.5 for Loin, tap Next, type 2 for Bone, tap Next. By weight, a cut now costs 11.00 per kg or lb and Loin has a margin of 24.1%. The yield on the ticket is now 85.0%. By value is the other choice. Reuse test on the ticket works out a new delivery. The gear on the front page opens Settings: unit, currency sign, copies, nudges and usage statistics.',
  services:
    'one, our own: a server that counts how many installs are in use, described in the next sentences. Tests, names, weights and prices are not sent to it. There is no sign-in, advertising, AI or other outside service. Nudges are local notifications that the device schedules itself, requested only after the first closed test, and each kind can be turned off in Settings. After three closed tests on three different days the system may show its rating prompt on the front page.',
  regulated:
    'not applicable. The app does arithmetic on weights and prices the user enters. It makes no food-safety, legal, tax or grading statement.',
});
