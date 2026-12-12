/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "coilnote",
  "name": "CoilNote",
  "title": "CoilNote: HVAC Superheat Log",
  "subtitle": "Subcooling & delta T readings",
  "categories": [
    "UTILITIES",
    "PRODUCTIVITY"
  ],
  free: true,
  "promoText": "Enter six temperatures at the unit. CoilNote shows superheat, subcooling and temperature split with the working, then keeps each visit's history per unit.",
  "keywords": [
    "refrigeration",
    "refrigerant",
    "technician",
    "service",
    "tech",
    "calculator",
    "ac",
    "air",
    "conditioning",
    "heat",
    "pump",
    "split"
  ],
  "tryIt": "tap Add your first unit, enter a label, then open it and tap New check. Type suction saturation and line temps, liquid saturation and line temps, and return and supply air temps. Superheat, subcooling and split update live with their formulas.",
  "description": "CoilNote is a field notebook for HVAC service readings. Type the numbers you already read at the unit and it does the subtraction, showing the formula and the values it used.\n\n• Low side: suction saturation and suction line temps give superheat\n• High side: liquid saturation and liquid line temps give subcooling\n• Air side: return and supply air temps give the temperature split\n• Set your own targets and tolerances per unit, taken from the equipment manufacturer; each result says WITHIN TARGET, HIGH, LOW or NO TARGET SET\n• Every unit keeps its visit history, so the next visit starts with a baseline\n• Units grouped by customer site, with make, model, serial, refrigerant label, metering device and filter size\n• Large readouts, a decimal keypad and high contrast for bright sun and dark attics\n• Fahrenheit or Celsius, shared as plain text, exported to CSV, backed up and restored\n• Free. No account. Your records stay on your device.\n\nCoilNote records the temperatures you enter and does arithmetic on them. It has no pressure-temperature data, does not suggest a charge and does not diagnose a system. Targets are the values you enter. Always follow the equipment manufacturer's instructions and your own training.",
  "purpose": "CoilNote is a field notebook for HVAC service readings: the technician types the pressures and temperatures they read and it calculates superheat, subcooling and temperature split, showing each formula, and keeps the history per unit.",
  "audience": "HVAC service technicians.",
  "regulated": "not applicable. CoilNote only subtracts the values the user enters; it does not diagnose equipment or connect to gauges or refrigerant tools.",
});
