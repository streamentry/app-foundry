/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "hoistlog",
  "name": "HoistLog",
  "title": "HoistLog: Elevator Maintenance",
  "subtitle": "Mechanic route & tasks due",
  free: true,
  locales: require('./store-locales.cjs'),
  releaseNotes: '• HoistLog now speaks 34 languages.\n• Pick every due task in one tap when you log a visit.\n• A symbol on every action and status.',
  reminders: true,
  "categories": [
    "PRODUCTIVITY",
    "BUSINESS"
  ],
  "promoText": "Your elevator route by building: units with overdue or due tasks, visits you have logged, and findings that stay open until you close them.",
  "keywords": [
    "escalator",
    "lift",
    "service",
    "log",
    "findings",
    "callback",
    "building",
    "technician",
    "contractor",
    "inspection",
    "schedule",
    "unit"
  ],
  "tryIt": "tap Add your first building, add a unit, then Add tasks from templates. Tap Log visit, mark a task done and add a finding. The route and the unit's task cells update immediately.",
  "description": "HoistLog is a route log for elevator mechanics and small elevator contractors. See this month's route by building, with each unit's recurring tasks and an honest status in words.\n\n• Route view: buildings sorted by most urgent, with counts like 2 overdue, 3 due this month, 1 open finding\n• The hoistway stack: each unit is a shaft of task cells, labelled OVERDUE, DUE, OK or NO DATE, readable in poor light\n• Your own task templates and intervals; next due is last done plus the months you set\n• Log a visit in under a minute: pick every due task in one tap, then add a call-back, work notes and new findings\n• Findings stay open until you close them with a date and resolution; closed findings stay in the history\n• Optional monthly summary on the 1st, as a local notification\n• CSV export, backup and restore. No account. Your records stay on your device.\n• Free, with no ads, and it works offline\n\nAnonymous usage statistics (app opens, session length and feature counts) are sent to our server by default. They never include what you enter. You can turn them off in Settings.\n\nHoistLog records what you enter and does date arithmetic. It is not an inspection, code-compliance or safety tool, and the starter task names and intervals are editable starting points to confirm against your jurisdiction and maintenance control program. Do not store door or lockbox codes in access notes. Not affiliated with any elevator manufacturer or authority.",
  "purpose": "HoistLog is a route log for elevator maintenance: buildings, units, recurring tasks per unit and findings that need follow-up, with this month's route and an honest status in words.",
  "audience": "elevator mechanics and small independent elevator contractors.",
  "regulated": "not applicable. HoistLog records the mechanic's own maintenance work; it does not issue inspection certificates or state compliance with any elevator code.",
});
