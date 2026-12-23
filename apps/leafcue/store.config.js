/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'leafcue',
  name: 'Leafcue',
  free: true,
  reminders: true,
  title: 'Leafcue: Plant Watering',
  subtitle: 'Watering reminder, offline',
  categories: ['LIFESTYLE', 'PRODUCTIVITY'],
  promoText: 'See which plants are thirsty today, water with one tap and get a reminder on each plant\'s day. No ads, no account, no internet needed.',
  keywords: ['orchid', 'houseplant', 'garden', 'care', 'schedule', 'tracker', 'water', 'planner', 'indoor', 'succulent', 'herb', 'log', 'backup', 'leaf'],
  tryIt: 'tap + to add a plant (name, room, water every N days, last watered) and Save. The home screen lists plants by due date; tap the drop to water one, or Water all. Tap Undo to take a watering back. Settings → Watering reminders asks for notification permission.',
  purpose:
    'Leafcue is a plant watering reminder. The user adds each plant with how often it needs water; the app shows which plants need water today, records each watering with one tap and, if the user turns reminders on, schedules a local notification on each plant\'s due day.',
  audience: 'houseplant and garden owners of any age who want a simple reminder to water their plants, including people who prefer not to create an account.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. Reminders are local notifications scheduled on the device and are requested only when the user turns reminders on in Settings. The Privacy and Support links in Settings open in Safari.',
  regulated: 'not applicable. Leafcue gives no horticultural, medical or safety advice: watering schedules are entered by the user.',
  releaseNotes:
    '• Snooze a day: soil still wet? Move a plant to tomorrow without logging a watering.\n• Your rhythm: each plant shows its recent waterings and how often you water it.\n• Backup and restore: save your plants to a file and bring them to a new phone.\n• Better VoiceOver: water, snooze or edit a plant from its row.',
  description:
    "Leafcue is the plant watering reminder that stays out of your way.\n\nAdd each plant with how often it likes water. Leafcue shows who is thirsty today, sorted by due date, so you can water in one lap of the room.\n\n• A Today screen that counts the plants that need water now\n• One tap to water a plant, or Water all for everything that is due\n• Undo, in case you tapped the wrong plant\n• Soil still wet? Snooze a plant for a day without logging a watering\n• Reminders on each plant's day, at the hour you choose (optional)\n• Water every 1 to 90 days, with quick choices for 3, 7, 14 and 30\n• Rooms for each plant, so you can find it fast\n• See your recent waterings and how often you actually water, then adopt that rhythm in one tap\n• Edit a plant's schedule, or log a day you forgot to record\n• Save a backup file and restore it on a new phone\n• Light and dark appearance, large tap targets and VoiceOver labels\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nYour plants stay on your phone. Schedules are your own reminders, not care advice. Leafcue is free.",
});
