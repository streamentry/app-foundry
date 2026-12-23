/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  slug: 'drytrace',
  dir: __dirname,
  name: 'DryTrace',
  title: 'DryTrace: Water Damage Drying',
  subtitle: 'Moisture map & daily readings',
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  free: true,
  reminders: true,
  promoText: 'Mark moisture points once, read them every day, and watch each one fall toward its dry goal. Share a drying log your adjuster can read.',
  keywords: ['restoration', 'mitigation', 'dehumidifier', 'meter', 'flood', 'log', 'job', 'equipment', 'report', 'goal', 'dry', 'leak', 'contractor'],
  tryIt: 'tap Start your first job, enter a name and loss date, add a room, then Add a moisture point with a dry goal. Open the job and tap Take today\'s readings to enter a value. The point shows its status and drying curve.',
  description: [
    'DryTrace keeps the daily drying record for a water-damage job: where you read, what you read, and how each point is moving toward its dry goal.',
    '',
    '• Jobs with a loss date, address and your own category and class labels',
    '• Rooms with moisture points: material, location, meter mode and a dry goal from your own reference reading',
    '• A daily readings flow that steps through every point with a large number field and the previous value',
    '• A drying curve for each point and a status written in words: at goal, drying or not read today',
    '• Equipment days counted from the day a unit is placed to the day it is removed, with the formula shown',
    '• A drying log as a PDF or CSV that you share when you choose',
    '• An optional daily reminder at a time you pick',
    '• No account. Your records stay on your device. Free.',
    '',
    'DryTrace is a personal record keeper. Readings, goals and dates are what you enter from your own meter. It does not measure moisture, set drying goals or judge a structure, and it is not an inspection, standards or insurance document.',
  ].join('\n'),
  purpose: 'DryTrace logs daily moisture readings at marked points on a water-damage job, shows each point\'s status against its dry goal and a drying curve, and shares a report. It replaces paper moisture maps.',
  audience: 'water-damage restoration technicians.',
  regulated: 'not applicable. DryTrace records the technician\'s own meter readings and goals; it does not connect to meters or certify that a structure is dry.',
});
