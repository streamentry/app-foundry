/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing draft. Nothing of it was sent to a store. The review contact comes from environment variables.
// App Privacy, entered by hand (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product Interaction) and
// Identifiers (Device ID), purpose Analytics. No tracking. Release after approval is automatic for every app.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'wingcall',
  name: 'Wingcall',
  free: true,
  automaticRelease: true,
  reminders: true,
  title: 'Wingcall: Recital Planner',
  subtitle: 'Running order with real times',
  categories: ['PRODUCTIVITY', 'EDUCATION'],
  promoText:
    'When does the recital end, and who should be in the wings? Put the acts in order, see the stage changes counted in, and run the day with one button.',
  keywords: [
    'running',
    'order',
    'music',
    'teacher',
    'studio',
    'concert',
    'program',
    'stage',
    'timing',
    'call',
    'sheet',
    'offline',
  ],
  tryIt:
    'on the first page tap Open sample. It is a made-up recital; every name in it ends in "Sample". Tap it to see the programme: the clock is on the left, a taller block is a longer act, and the hatched bands are the stage changes the app calculated. The top line says when it ends and how far over the target that is. Tap a remark under it to jump to the act. Hold the three lines on an act and drag it: the end time changes as you move. The arrow at the top takes it back. Tap Suggest, read the reasons and tap Apply order. Tap Papers to make the audience programme or the backstage call sheet. Tap Run, then Start and Finish for each act: the page shows now, next and who waits, and how far behind you are. To make your own, go back, tap Add recital, save it and tap Add act.',
  purpose:
    'Wingcall plans a student recital and keeps time on the day. The teacher enters acts with performers, piece, length and what stands on stage. The app calculates the stage changes, the start of every act and the end, points out clashes, can suggest an order, and compares plan and actual times.',
  audience:
    'independent music teachers and small studios who organise student recitals. It is a tool for adults who teach, and is not directed to children.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. No account, login, advertising, AI service or payment processor. Order suggestions are calculated on the device by fixed rules. Reminders are local notifications, requested only after the user has built a first programme of their own, or turns one on in Settings. They never show a performer’s name and can be turned off in Settings. The system review prompt may appear after repeat use.',
  regulated:
    'not applicable. The app stores performer names typed by the teacher, on the device only. It asks for no ages, birth dates or photos.',
  description:
    'A recital with twenty short pieces is not twenty short pieces long. Between them somebody moves a stand, lowers the piano stool, waits for a cellist to find the endpin hole. Wingcall counts that too.\n\nPlan it. Add each act with who plays, what, how long, and what stands on stage. The programme appears as a clock: times down the side, long acts taller than short ones, and the stage changes drawn between them. At the top: when it ends, and whether that is before you have to be out of the hall.\n\nMove it. Drag an act and watch the end time change under your finger. Wingcall points out a student who plays twice in a row, an accompanist with two jobs, an act nobody has timed, a long programme with no interval.\n\nAsk for an order. Suggest puts acts with the same setup together, keeps repeat performers apart and leaves your pinned acts where they are. It tells you how many minutes that saves, and why, before you accept it.\n\nRun it. On the day there is one button: start, finish, start. You see who is on, who is next and who should be waiting in the wings, how far behind you are, and the new end time. If the phone restarts, it carries on where it was.\n\nPrint it. A programme for the audience without times. A call sheet for backstage with them. Text for a message, a table for a spreadsheet. Afterwards, planned against actual, act by act.\n\nGood to know: the change times it starts with are guesses, so time a few in your own hall. One phone holds the book; a backup file moves it to another. English only for now.\n\nStudents’ names stay on your phone and appear only in the papers and files you share. No ages, no birth dates, no photos. It is free, with no account and no ads, and works without a signal. We receive anonymous usage statistics (app opens, session length, feature counts, never what you type) unless you switch that off in Settings.',
});
