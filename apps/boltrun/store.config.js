/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata reads this file with require(). */
// The App Store listing of Boltrun, en-US. Nothing here has been sent to a store. The review contact comes from ASC_REVIEW_*.
// To answer by hand in App Privacy (docs/TELEMETRY.md): Data Not Linked to You, Analytics: Product Interaction, Device ID.
// Nothing is used to track.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

const paragraphs = (...parts) => parts.join('\n\n');
const lines = (...parts) => parts.join('\n');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'boltrun',
  name: 'Boltrun',
  title: 'Boltrun: Upholstery Fabric',
  subtitle: 'Yardage calculator with layout',
  categories: ['BUSINESS', 'UTILITIES'],
  free: true,
  reminders: true,
  // Released by itself once approved; the shared script does this for every app.
  automaticRelease: true,
  promoText:
    'How much cloth for that chair, with a 27 inch repeat? Enter the pieces, see them laid on the roll, and order the length that comes out.',
  keywords: [
    'sofa',
    'couch',
    'chair',
    'cushion',
    'repeat',
    'railroaded',
    'yards',
    'cutting',
    'reupholster',
    'welt',
    'sewing',
    'offline',
  ],
  tryIt:
    'tap New job, then Dining seat. The worksheet says 3/4 yd and shows the roll. Scroll to Unnamed cloth and tap it, tap Repeat along the roll, press 2 and 7 on the pad, and tap Save. The worksheet now says 1 1/2 yd, because the motif is centered on the seat and one spare repeat is added. Tap Open the roll, pinch or drag it, and touch the piece: the page says why it lies there. Go back and tap Cut sheet, then Share PDF. Back on the worksheet tap Quoted: the page offers nudges, and either answer is fine. The gear on the first page opens Settings with backup, nudges, units and currency.',
  purpose:
    'Boltrun works out how much upholstery fabric a job needs. It lays the cut pieces on the width of the roll, respects the pattern repeat, the direction of the cloth and seam allowances, adds welt strips, and shows the layout with a cutting order.',
  audience: 'upholsterers in small workshops and people who re-cover furniture at home.',
  services:
    'One of our own: a small server that counts how many installs are in use, described in the next sentences. Jobs, sizes, prices and notes are never sent to it. There is no sign-in, no advertising, nothing for sale, no AI and no service of anybody else. Nudges are scheduled by the device itself, are offered only once a job has been marked as quoted or when a switch is turned on in Settings, and each kind has its own switch. After several finished jobs on different days the system may show its rating prompt on the first page.',
  regulated:
    'not applicable. It is a calculator for cutting cloth. The typical sizes it offers are starting points and are labeled as typical until the owner changes or confirms them.',
  description: paragraphs(
    'A chair is fourteen pieces of cloth. The repeat decides how far apart they lie, and the roll is only so wide. Boltrun puts them on the roll and tells you what to order.',
    'You enter the pieces as you measure them. The pad has the eighths of an inch on it. You enter the cloth: width, repeat, half drop, one way or not. The length to order stands at the top and moves with every change.',
    lines(
      'THE ROLL',
      'Every piece is drawn to scale, with repeat lines and motifs. Pinch it, drag it, touch a piece and read why it lies there: a motif sits in its middle, its top edge starts on a repeat line, or it matches the rest of its set.',
    ),
    lines(
      'UP THE ROLL OR RAILROADED',
      'If the cloth allows both, you see both lengths side by side and pick one.',
    ),
    lines(
      'WELT',
      'Straight or bias strips come out of the cloth beside the pieces first. Only what is missing adds to the length.',
    ),
    lines(
      'THE CUT SHEET',
      'Pieces numbered in cutting order, each with its size and its place from the cut end and the left edge. Share it as a PDF with the drawing or as text. The list of pieces comes out as CSV.',
    ),
    lines(
      'ALSO',
      'Eight kinds of furniture to start from, with typical sizes that stay marked as typical until you have measured.',
      'Seam allowance, a percentage for waste, and a spare repeat for rolls that start in the wrong place.',
      'A price per yard or meter, and what the order costs.',
      'Inches and yards, or centimeters and meters.',
      'Cloth you use often, kept on a shelf.',
      'A nudge if a quote goes quiet, if you want one.',
    ),
    lines(
      'WHAT IT DOES NOT DO',
      'It lays rectangles, not curved shapes, and does not carry a pattern on across a seam or from back to seat. It works by rule: a shorter layout may exist, and a good cutter may find it. Check the layout against the cloth before you cut. It has no invoices, no customer list and no sync between devices.',
    ),
    'Your jobs are stored on your device and open without a signal. There is no account, no advertising and nothing to buy. Make a backup file whenever you like.',
    'One thing we do receive: anonymous usage statistics, which are app opens, session length and feature counts. They go to our own server, are not linked to you and never contain what you enter. You can turn them off in Settings.',
  ),
});
