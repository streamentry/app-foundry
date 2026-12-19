/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
// No health, therapy, posture, pain-relief or injury-prevention claims: DeskBreak offers gentle seated movement cues.
const fs = require('node:fs');
const path = require('node:path');
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

const localesFile = path.join(__dirname, 'store-locales.cjs');

const metadata = appleMetadata({
  dir: __dirname,
  slug: 'deskbreak',
  name: 'DeskBreak',
  title: 'DeskBreak: Seated Stretches',
  subtitle: 'Desk break reminders, offline',
  free: true,
  reminders: true,
  purpose:
    'DeskBreak guides a short seated movement break (30 seconds, 1 minute or 3 minutes) for people who work at a desk. Each break shows one gentle movement at a time: an animated figure performs it, with a live cue, a countdown ring and Pause, Swap move and End early controls. Under Reduce Motion the figure shows still poses. Optional local reminders follow the work days, hours and interval the user chooses, with a lunch mute and a one-tap pause for meetings. The last seven days of completed breaks are shown as a small chart. Settings and break times are stored on the device.',
  audience:
    'adults who sit at a desk for long stretches, at home or in an office, and want a simple prompt to stand up from focus and move gently between meetings.',
  regulated:
    'not applicable. DeskBreak offers general, gentle seated movement cues written in plain language. It makes no medical, therapeutic, diagnostic, posture, pain-relief or injury-prevention claims, tells users to stop if a movement is uncomfortable, does not read health data or use HealthKit, and includes no third-party protected material.',
  locales: fs.existsSync(localesFile) ? require(localesFile) : undefined,
  categories: ['HEALTH_AND_FITNESS', 'PRODUCTIVITY'],
  promoText:
    'A guided seated break in one tap: gentle neck, shoulder, hand, eye, back and ankle moves, with quiet workday reminders you can pause for meetings.',
  keywords: [
    'stretch',
    'desk',
    'break',
    'reminder',
    'office',
    'sitting',
    'chair',
    'workday',
    'move',
    'timer',
    'mobility',
    'stand',
  ],
  tryIt:
    'tap Start break. A one-minute guided break starts: the figure performs the move while the cue and countdown ring follow along; try Pause, Swap move and End early. Then tap Reminders, choose Reminders on, pick work days and hours and tap Save schedule (the app asks for notification permission at that point). Back on the home screen, tap Pause 30m to quiet reminders for a meeting.',
  description:
    'DeskBreak is a short, guided break you can take without leaving your chair. Tap Start break and follow one gentle movement at a time. An animated figure shows the move, a live cue says when to turn, hold or switch, and a ring counts down.\n\n• Breaks of 30 seconds, 1 minute or 3 minutes\n• Twelve seated moves across six areas: neck, shoulders, hands, eyes, back and ankles. Start with one area or let DeskBreak rotate\n• Pause, swap a move or end early at any time. Pausing keeps your place, and early exits are never counted against you\n• Quiet reminders on the work days and hours you choose, every 30 to 120 minutes, with an optional lunch mute\n• Meeting coming up? Pause reminders for 30 or 60 minutes, or for the rest of the day, in one tap\n• A small chart of your breaks over the last seven days. No streaks, scores or nagging\n• Optional gentle haptic taps at each new move and each switch of side\n• Respects Reduce Motion with still poses\n• Works offline. No account, ads, tracking or in-app purchases. Your settings and break times stay on your device\n\nUse a stable chair that does not roll. Move within an easy range, breathe normally and skip anything that feels uncomfortable. Stop if you feel pain or dizziness. DeskBreak offers general movement cues and is not medical advice or a treatment. The app screens are in English.',
});

// Hold the approved version for a manual release: physical-device QA and performance measurement on the signed
// candidate are still open (DESIGN.md, QA-checklist.md), so approval must not publish it automatically.
metadata.apple.release = { automaticRelease: false, phasedRelease: false };

module.exports = metadata;
