/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "ampbench",
  "name": "AmpBench",
  free: true,
  "title": "AmpBench: Electric Calculator",
  "subtitle": "Voltage drop, Ohm's law & AWG",
  "categories": [
    "UTILITIES",
    "PRODUCTIVITY"
  ],
  "promoText": "Ohm's law, power, voltage drop and AWG circular mils with the formula and working shown for every answer. Save calculations to job sheets.",
  "keywords": [
    "electrician",
    "wire",
    "size",
    "power",
    "watts",
    "amps",
    "volts",
    "ohms",
    "kcmil",
    "circular",
    "mils",
    "cable",
    "conductor",
    "electrical",
    "job"
  ],
  "tryIt": "tap Voltage drop, enter 100 A, 200 ft, size 2, 240 V and K 12.9 (copper), then read the working under the result and tap Save to sheet.",
  "description": "AmpBench is a set of electrical calculators that show their work. Every answer comes with the formula, the values put into it and the rounding step, so you can check it against your own hand calculation.\n\n• Ohm's law and power: enter any two of volts, amps, ohms and watts, and the other two are worked out\n• Voltage drop: single- or three-phase, copper or aluminium with an editable K constant, by AWG/kcmil size or circular mils, in feet or metres, against a percentage limit you set\n• Circular mils and AWG: diameter, circular mils and area from the geometric formula, for 4/0 to 40 AWG and 250 to 1000 kcmil\n• Job sheets: save calculations with their working under a named job, then share the sheet as text or CSV\n• Backup and restore, and delete all data at any time\n• No ads, no account. Your calculations stay on your device.\n\nAmpBench does arithmetic on the values you enter, using published physics and geometry. It does not include ampacity, conduit fill or box fill calculators, which depend on licensed code tables. It is not a code reference and cannot tell you whether an installation is acceptable. Check results against the rules that apply to your job.",
  "purpose": "AmpBench is a set of electrical calculators (Ohm's law, power, voltage drop) that show their working: the formula, the values entered and the rounding step, so a result can be checked by hand and saved to a job sheet. It replaces scribbled hand calculations that cannot be shown to a foreman or inspector later.",
  "audience": "electricians and apprentices working on site.",
  "regulated": "not applicable. AmpBench only does arithmetic on the values the user enters and shows the formula; it does not certify electrical work, state code compliance or include third-party protected material.",
});
