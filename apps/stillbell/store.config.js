/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'stillbell',
  name: 'Stillbell',
  free: true,
  reminders: true,
  title: 'Meditation Timer: Stillbell',
  subtitle: 'Simple bell timer, offline',
  categories: ['HEALTH_AND_FITNESS', 'LIFESTYLE'],
  promoText: 'Pick the minutes, press Begin, and sit. A singing-bowl bell opens and closes the session, with optional interval bells. No ads, no account, no internet needed.',
  keywords: ['mindfulness', 'bell', 'zen', 'breathing', 'calm', 'sit', 'interval', 'relax', 'bowl', 'prayer', 'breathwork', 'yoga', 'focus', 'sleep'],
  releaseNotes:
    'New History screen: your last seven days as columns and your recent sits, each marked complete or ended early. The session ring now fills with small beads as you sit. Screen readers announce when a sit starts, pauses and ends. Your saved history is kept safe if it ever cannot be read, and Home tells you if a save fails. The end bell stays quiet if you come back long after the sit ended.',
  tryIt: 'on the home screen choose the minutes (presets or the stepper) and tap Begin. A 10-second settle-in counts down, a bell rings and the session runs; tap the pause button or the stop button to end early. The clock button on the home screen opens History. Settings has start, end and interval bells, and a chime-when-locked option that asks for notification permission.',
  purpose:
    'Stillbell is a meditation timer. The user chooses a number of minutes and the app counts down, ringing a bell at the start, at optional intervals and at the end, then records the minutes sat in a private local history with a daily streak.',
  audience: 'adults and teenagers who meditate, pray or want a quiet timer, including people without a reliable internet connection.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor. The only optional system feature is a local notification, scheduled on the device when the user turns on "Chime when locked" in Settings. The Privacy and Support links in Settings open in Safari.',
  regulated: 'not applicable. Stillbell makes no medical or mental-health claims; it is a timer and does not diagnose, treat or promise any outcome.',
  description:
    "Stillbell is a quiet timer for sitting.\n\nPick how long, press Begin, and put the phone down. A singing-bowl bell opens the session, optional interval bells mark the time, and a last bell tells you it is over. The screen stays on while you sit, and the clock is always accurate even if you pause.\n\n• Presets from 5 to 45 minutes, or any length from 1 minute to 3 hours\n• Start, end and interval bells (every 5, 10 or 15 minutes)\n• A short settle-in countdown before the session begins\n• Pause and resume, or end early and keep the time you sat\n• Minutes today, this week and your streak, kept privately on your phone\n• A History view of the last seven days and your recent sits\n• Optional chime if the screen locks\n• Light and dark appearance, large controls and VoiceOver labels\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nStillbell is a timer, not a medical product. It is free.",
});
