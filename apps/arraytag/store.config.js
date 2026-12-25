/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require(). */
// Listing draft for the App Store (en-US). It has been sent nowhere. The review contact comes from ASC_REVIEW_*.
// App Privacy is a form that a person fills in (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product
// Interaction) and Identifiers (Device ID), for Analytics. Nothing is used for tracking. The camera collects nothing.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'arraytag',
  name: 'Arraytag',
  free: true,
  reminders: true,
  // The shared script does this for every app. It stands here so that it can be read back.
  automaticRelease: true,
  title: 'Arraytag: Solar Serial Map',
  subtitle: 'Panel serials on a roof layout',
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  promoText:
    'Scan a module, and its serial lands on the roof drawing. The frame moves to the next place. Any brand, no account, no signal needed.',
  keywords: [
    'photovoltaic',
    'module',
    'barcode',
    'scanner',
    'installer',
    'string',
    'inverter',
    'pv',
    'roof',
    'offline',
    'csv',
  ],
  tryIt:
    'tap See a sample to open an invented roof with one repeated serial, or start fresh: tap Add job, name it "Test roof", tap Draw roof, set 2 rows and 3 columns, tap Save face. Tap Fill. No solar module is needed: type TS440001 in the field and tap Place; the serial lands on row 1, column 1 and the orange frame moves on. Tap the barcode symbol to use the camera instead (it asks for permission there) and point it at any Code 128, Code 39, QR or DataMatrix code of 4 to 40 letters and digits. Place TS440001 a second time: the app says where that serial already is. Tap Strings, Add string, then tap modules in order. Tap Done, then a module, then Swap module to replace it and keep the old serial. The share symbol makes the PDF and the CSV.',
  purpose:
    'Arraytag records which solar module lies where. An installer draws the roof faces, then scans or types each serial number onto its place. Repeated serials, serials unlike their neighbors, empty places and strings with the wrong number of modules are listed. The map is handed over as a PDF or CSV, and a technician can later find a module by the last digits of its serial.',
  audience: 'residential solar installers and service technicians in small companies.',
  services:
    'Our own usage statistics, described next, and nothing else. No sign-in, no advertising, no payments, no AI. The camera image is read on the device to find a barcode; it is not stored or sent. Reminders are timed by the device: the question comes after a roof face is complete or a map was handed over, or when a reminder is switched on in Settings. After several finished maps on different days the system may show its rating prompt on the first screen.',
  regulated:
    'not applicable. Arraytag stores what is read from a label. It does not check whether a serial is genuine, and it makes no electrical, safety or warranty statement.',
  description:
    'Three years from now, module 7 on string B has a hot spot, and the maker wants its serial number. It is printed on the back, under the glass, on the roof.\n\nArraytag is for writing it down on the day when it was easy.\n\nDRAW THE ROOF\nRows, columns, upright or lying. Tap away the places where the chimney and the skylight are. A house can have twelve faces.\n\nFILL IT\nPick the first place and how you walk: in rows, back and forth, or down the columns. Scan, and the serial lands. The orange frame is already on the next place. The roof stays on screen the whole time, so you see where each one went.\n\nLabel facing the rail? Skip it. Torn? Type it: the beginning that its neighbors share is there already.\n\nLET IT DISAGREE\nThe same serial twice, a letter O among zeros, a module from another pallet, a place left empty, eleven modules on a string of twelve. Arraytag points at the place. You decide.\n\nHAND IT OVER\nA PDF with every face drawn and every serial listed, or a CSV for the office. If something is still open, the page says so.\n\nCOME BACK TO IT\nType the last digits of a serial and see which roof it is on. Swap a module, and the old serial stays in the history with day and reason.\n\nWHAT IT IS NOT\nIt does not talk to inverters or monitoring portals, import layouts, or sync between phones. It does not know whether a serial is genuine and gives no electrical or warranty advice. English only for now.\n\nYOUR ROOFS\nThey are stored on your phone and work without a signal. A backup file goes wherever you send it. Free, without ads or an account.\n\nWe do count how many people use the app: anonymous usage statistics (app opens, session length, feature counts) go to our own server. They are not linked to you and never hold a serial, a name or anything else you enter. Settings has the switch.',
});
