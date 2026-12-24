# Furrowlot: product-specific design brief

2026-12-24, launch-factory draft. Assumptions until five market gardeners are observed. No screen has been seen on a simulator or device.

**Audience / accessibility needs:** One or two people at a wash and pack table, outdoors or under a tunnel, in glare or at dusk, with wet, cold or gloved hands and a scale beside the phone. Large fixed-width figures, 48pt targets, the app's own number keys so no system keyboard covers the result, text scaling, no meaning by color alone.

**One job the first screen must accomplish:** Show how much has been weighed today and which lots still have weight with no destination, with one button to weigh the next crate.

**Current alternative, point of improvement:** A clipboard at the table, typed into a spreadsheet later. See `BRIEF.md`. Competitor captures: not taken.

**Design thesis:** _The field from above._ A bed is a strip, as wide on screen as the bed is long on the ground, with furrow lines along it. The green part of the strip is its weight per metre against the best bed. The strip always means the same thing, weight per length of bed, and appears only where that is what is shown (Field and Bed); a lot shows each bed's share as a plain bar. So the Field screen is a plan of the farm and not a chart about it. A lot is the tag tied to its crate: a punched hole, a stamped code. Strips and tags should endure; colors and type may change.

**Hierarchy / flow:** Three standing views in a tab bar, because a grower moves between them all day: 1. Today: the day's net weight, today's lots, lots still to send, Weigh crate. 2. Field: every bed to scale. 3. Season: totals by crop and by where it went. From these: Weigh (the scale reading, its keys and the net fixed above Save; crop, bed, container and day above them, folded to one line after the first crate), Lot (code, beds, crates, where it went, what is left), All lots (found by code, crop, bed, date or destination), Send, Bed, Farm setup, Settings. Season ends with Records: the harvest sheet, the sent sheet, and a copy of the whole log.

**Primary interaction:** Weigh stays open after Save and keeps the crop, bed and container, so a row of crates is one number and one tap each. The lot code to write on the crate appears with an undo.

**Unconventional choice:** The scale reading is typed, not the net weight. The subtraction of the containers is shown as a line of arithmetic under the reading, so a wrong crate count is seen before it is saved.

**Composition:** Ledger paper. Totals sit on a heavy rule like the foot of a column. Lists are ruled lines inside a square-cornered sheet. No shadows, no floating cards.

**Typography:** Weights and lot codes in the platform's fixed-width bold (Menlo on iOS, monospace on Android), like a scale readout or a stamped label, so columns line up and a code reads the same on screen and on the crate. Titles in the platform's book serif (Georgia on iOS, serif on Android). Body in the system sans. No font files. Growth limits in `src/domain/growth.ts`.

**Palettes (semantic, light and dark):** Straw paper and dark soil ink; dusk soil and pale straw in the dark theme. Leaf green is only weight that is picked and accounted for, and the one filled button. Tag amber is only weight still waiting for a destination. Cull red is only what was thrown away or is about to be deleted. Every state color comes with a symbol and a word ("All sent" with a check, "3.2 kg left" with a clock, "6.7% culled" with a raised hand). Values in `src/ui/palette.ts`; `tests/palette.test.mjs` holds text to 4.5:1 and strip outlines and fills to 3:1 in both themes.

**Shape / density:** 6pt corners, like cut card and timber. The only round thing is the hole in a tag. Rows are 56pt, chips and keys 48 to 60pt. Dense where it is read (lists), roomy where it is pressed (keys).

**Icons and controls:** `@foundry/icons`, regular weight, soil colored when they label a row. One filled button per screen. Choices are cut tags; the chosen one carries a check.

**Art direction:** Original vector icon (`assets/icon.svg`): three bed strips of different lengths, part green, and one amber tag. No photographs or generated art. Signature visual element: the bed strip. Illustration: none beyond strips and tags.

**Motion:** System transitions and a selection tick on keys and tags; a success tap when a crate or a send is saved. Nothing animates on its own, so reduced motion needs no alternative.

**Important states:** Empty farm (set up); nothing weighed today; lot with weight left; lot all sent; reading that leaves nothing after the containers; sending more than is left; a crop whose code is fixed; storage that cannot be read (nothing is overwritten); notes not allowed.

**Platform differences:** Native stack and tab bar on each platform, system alerts for confirmations, the system share sheet and file picker for export and restore. The keypad is the app's own on both.

**Right-to-left and scaling:** Layout uses start and end, so strips fill and tags hang from the reading edge. The keypad keeps digit order. At the largest text sizes rows wrap rather than shrink; figures stop growing before body text does.

**Voice of the notes:** Someone at the wash table with a clipboard: dry, exact, a little wry, never cheering. Every line names something in the log. Concepts: a lot that never left the table ("CAR-0715 still has 3.2 kg with nowhere to go."), a bed off its own rhythm ("North 2 has been quiet for 9 days. Either it is done or it is bolting."), the week weighed up ("Seven days, 84 kg. Kale led at 31 kg."). Do: name the lot, bed or crop and the figure. Do not: praise, hurry, guess at the weather, or speak when nothing is in the log. Six lines per trigger in `src/domain/nudges.ts`; a line is never used twice running. What makes it unconventional: the bed note is timed by that bed's own picking rhythm, not by a calendar.

**Anti-patterns:** A net-weight field with a system keyboard. Pie charts. A dashboard of cards. Color as the only sign that a lot is waiting. Any wording that suggests certification, compliance or food safety.

**Performance budgets (not measured):** Cold launch to a usable Today under 1.5 s on the slowest supported device with 3,000 crates. Key press to figure under 50 ms. Save crate to bar under 150 ms. No dropped frames scrolling 500 lines. Peak memory under 250 MB. Download under 30 MB.

**Different from Hatchpar and Pricerung** (the two newest siblings), in all six dimensions: hierarchy (three standing tabs over one log, not a dated plan or a catalogue), composition (ruled ledger sheets and a scale drawing of the field, not a board of tiles or ranked rows), typography (fixed-width figures and a book serif, not Futura or condensed Avenir), shape and density (square 6pt sheets and ruled lines, not soft 16pt cards and pills or printed labels), imagery (bed strips and crate tags, not pans or a ladder), interaction (the app's own number keys and a screen that stays open for the next crate, not ticking, stepping or ranking). Settings holds units, notes, the statistics switch and Delete everything only; sheets and copies of the log are under Season, in Records, where the season's paperwork belongs.

**What is shared with Hatchpar, measured** (independent review, 2026-12-24, share of 8-token sequences also found in Hatchpar; 16% of Furrowlot's code overall, 14% against Pricerung): `ui/notSaved.ts`, `links.ts`, `haptics.ts` and `domain/tap.ts` 100%; `domain/growth.ts` 80%, `nav.ts` 79%, `services/nudges.ts` 76%; `ui/type.tsx` 58%, `services/files.ts` 55%; `store.ts` 44%, `app/_layout.tsx` 41%; `app/settings.tsx` 35% and `ui/kit.tsx` 32% (both measured before Settings was cut down and Records moved to Season); the Today, Field and Season screens 17 to 19%. So: the plumbing (storage wrapper, navigation guard, notification and file services, text scaling) is the same maker's chassis; the screens are not. A reviewer comparing the three apps would still recognise the full-width bottom button with an icon and the unreadable-data flow.
