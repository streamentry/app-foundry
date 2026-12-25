# Arraytag: product brief

Queue entry: rank 167, Q26-A49, "Solar panel serial map". Written 2026-12-25, before any code.

**Demand not validated.** This was built by the scheduled launch task. No installer has been asked, no rival was
installed, and every statement about being better than something else is a hypothesis.

## Who and what for

- **User:** a residential solar installer or service technician in a company of 1 to 10 people, on a roof or beside the
  pallet, often without a signal.
- **Job:** before the modules are fixed down, tie each serial number to its place: roof face, row, column, string. Years
  later "string 2, module 7" can then be matched to a serial without lifting glass.
- **Handed over:** a PDF map and a CSV, for the customer and the office.
- **Today:** a hand-drawn string map with the peel-off stickers, or a spreadsheet typed up in the evening.
- **Search phrase (hypothesis, en-US):** `solar panel serial map`. Volume: unknown.

## The name

"Arraytag" is a working name and is **not cleared**. One web search on 2026-12-25 for `"Arraytag" app OR software OR company
solar` returned no product or company of that name. It did return neighbours that start with "Array": ArrayApp by
APsystems (installer tool), ArrayMeter (Solar Data Systems), ArrayBots SolarOps, and ARRAY Technologies (trackers). None is
a direct clash. This was one search, not a trademark or store-name search.

## Alternatives, seen on 2026-12-25

Listings and product pages only, as supplied with the task. Nothing was installed or run. Prices, versions and grossing
rank were not recorded: unknown.

| Alternative                     | Link                                                                                                | What it is                                                                    | Why it differs                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------ |
| SolarEdge Mapper                | https://apps.apple.com/app/solaredge-mapper/id432768469                                             | Scans SolarEdge optimizer and inverter barcodes into a drawn layout, offline  | One brand, needs their account                               |
| Raptor Maps serial scanning     | https://raptormaps.com/features/solar-panel-serial-number-scanning                                  | Serial scanning in a platform for utility-scale sites                         | Enterprise, account                                          |
| Sitemark Field Link             | https://support.sitemark.com/en/articles/16189023-field-link-bulk-serial-number-scanning-user-guide | Fill run on a site map: the next panel is orange, rows or columns first, skip | Enterprise, account and licence. The closest in how it works |
| Geo Scan (Green Energy Trading) | https://apps.apple.com/us/app/geo-scan/id1061489909                                                 | Scans panel barcodes, checks for duplicates, sends the serials by email       | A list, no roof layout                                       |
| Enphase Installer App           | none checked                                                                                        | Array map made by scanning Enphase microinverters                             | From prior knowledge only, not looked up. One brand          |
| Sticker sheet or spreadsheet    | none                                                                                                | The strongest free alternative                                                | No check for repeats, gaps or a sticker in the wrong box     |

The independent review of 2026-12-25 read the pages of SolarEdge Mapper, Geo Scan and Field Link again and corrected two rows. A
search also named REC SunSnap (https://apps.apple.com/us/app/id1469807327, one brand) and Zeitview Serial ID
(https://apps.apple.com/us/app/-/id1616012858). Their listings were not opened. The fill run is therefore not new: what is left
of the difference is that it is free of a brand, an account and a licence.

**Recurring complaint about rivals: unknown.** No reviews were read, so none is claimed.

## Why someone might switch (hypotheses)

1. Any brand, no account, no signal needed, on the phone already in the pocket.
2. One step from label to place: the serial lands on a drawn position and the cursor moves to the next one.
3. It notices what paper cannot: a repeated serial, a serial unlike its neighbours, an empty place, a string with the
   wrong number of modules.

**Target, not measured:** time to map a 24-module array, and the number of wrong or repeated serials, against a sticker
sheet on the same roof. No baseline exists yet.

## One app or part of another

Standalone. No Foundry app draws a roof or ties a serial to a position. PitchSquare measures roofs for quotes, HoistLog and
FlareCheck keep inspections. The audience, the board and the moment of use are different.

## Outside the scope, and claims that are not made

- No claim about warranty, electrical design, safety or compliance. A serial is stored as read. Arraytag cannot tell whether
  it is genuine.
- No account, payment, advertising, cloud, sharing service or public content. Free, with no billing code.
- No string sizing, no monitoring, no import of a layout from another tool.
- English only.

## Stop condition

Park it if a free, brand-neutral phone app that draws serials on a roof layout offline already exists, or if five installers
who try it prefer their sticker sheet.

## Decisions made without asking

| Decision                                                             | Reason                                                                |
| -------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Product barcodes (EAN, UPC) are recognised and refused               | They are the same on every box, so they are never a serial            |
| A repeated or odd serial is held back with a question, not refused   | The earlier entry may be the wrong one, and mixed pallets exist       |
| Filling never overwrites; replacing is a swap or a correction        | An overwritten serial cannot be recovered on a roof                   |
| A job is one stored row                                              | One damaged job must not lock the others                              |
| Reminders never name a job                                           | A job name is often an address, and a lock screen is public           |
| Limits: 20 rows by 30 columns per face, 12 faces, 26 strings per job | Residential work; larger sites are Raptor Maps and Sitemark territory |
