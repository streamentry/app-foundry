/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Not sent to any store. Review contact name and phone come from env vars.
// automaticRelease is always true in appleMetadata (scripts/apple-store-metadata.cjs).
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'patchyard',
  name: 'Patchyard',
  free: true,
  reminders: true,
  title: 'Patchyard: Quilt Block Planner',
  subtitle: 'Cutting list and fabric to buy',
  categories: ['LIFESTYLE', 'UTILITIES'],
  promoText:
    'Pick a quilt size and a block. Get the block count, one cutting list per fabric and the yardage to buy.',
  keywords: [
    'quilting',
    'calculator',
    'yardage',
    'patchwork',
    'sewing',
    'binding',
    'backing',
    'triangle',
    'metric',
    'offline',
  ],
  tryIt:
    'tap New plan and then Save plan to accept the suggested 60 x 72 in quilt. The plan shows 5 x 6 blocks, the fabric to buy and the cutting list. Tap Cut in the bar at the bottom to tick the first line; the bar moves on to the next one. Tap the pencil and then a cell of the block to change its unit.',
  purpose:
    'Patchyard plans the cutting for a pieced quilt made from one repeated block. It turns a finished size into a block count, cut sizes with seam allowance, strips per fabric and the amount of fabric to buy, and keeps track of what is already cut.',
  audience: 'people who sew quilts at home.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Reminders are local notifications, off until the user turns them on after the first cut or in Settings. The system review prompt may appear after repeat use.',
  regulated:
    'not applicable. Patchyard does arithmetic on sizes the user chooses. The starting blocks are traditional geometric constructions; no published pattern is included.',
  description:
    'Patchyard plans the cutting for a quilt made from one repeated block.\n\nPick a size, from baby to king, or enter your own. Choose a block and tap its cells to change them: squares, half-square triangles, four-patches, nine-patches, flying geese or rails. Patchyard works out the rest and draws the quilt to scale, or its top left corner when there are very many blocks.\n\n• Blocks across and down, and how far the finished size is from the one you asked for.\n• One cutting list per fabric: how many strips, how wide, and how to cut them into pieces. Each line shows one of its strips to scale. Borders and sashing come with the lengths to cut.\n• Fabric to buy, with binding and backing, rounded up to an eighth of a yard or 10 cm.\n• Sashing, a border, seam allowance, fabric width and spare cloth to suit your project.\n• Inches or centimeters, never both in one plan.\n• Tick a line when all its strips are cut. The next line is always at the bottom of the screen.\n• Save plans, share the list as text, back up and restore.\n• Optional reminders about the next cut or the fabric to buy.\n\nNo ads and no account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include your plans.\n\nPatchyard is free. Cut and sew one test block before you cut everything.',
});
