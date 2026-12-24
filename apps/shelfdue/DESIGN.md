# Shelfdue: product-specific design brief

2026-12-24. Written before the screens. Nothing here has been seen on a device; every choice is an assumption until it is.

**Audience and needs.** One person on the shop floor before opening, phone in one hand, a sticker gun or a crate in the other, often at a cooler with cold fingers and poor light. They read dates all day, so dates must be large and exact. Many are not confident app users. Needs: large targets, no typing where a tap will do, text that scales, nothing that depends on colour alone.

**Job and success.** Know in one look how many batches need a hand today, walk them in shelf order, and record each in two or three taps. Success is a finished walk with nothing past its date left on sale, and a month's losses that the owner can read without a spreadsheet.

**Thesis: the shelf-edge label.** Everything in the app is the thing the user already reads on the shelf: a white label on steel, with the date as its biggest print, and a round yellow sticker when the price is cut. The app does not look like a form or a list of settings; it looks like a run of shelf labels.

**Information architecture.** Three standing views of one log. _Walk_: today's jobs only, grouped under ink aisle markers in the order the shop is walked. _Shelf_: every open batch by date, under a six-week bar chart standing on a shelf rail. _Losses_: one month at a time, the pulled value as the one big figure. Adding a batch, the batch itself, the markdown or pull form, shop setup and settings are pushed screens.

**Primary interaction.** The date keypad. A date is typed as digits on twelve large keys and read back in full with its weekday and days left before it can be saved. After saving, the screen stays for the next batch, because a delivery is many batches.

**Signature visual.** The sticker: a round yellow disc with the per cent in ink, tilted eight degrees as if stuck on by hand. A dashed outline when it is only suggested, solid yellow when the markdown is logged. The second is the date block: day number large, month under it, in the colour of the batch's state.

**Composition.** Walk opens with one figure (batches to check) on a label, the single filled button under it, then the run of labels. Each label reads left to right as a shelf label does: date, product and count, sticker.

**Typography.** Figures, headings and the words beside figures use the platform's heavy condensed face (Avenir Next Condensed on iOS, sans-serif-condensed on Android), with tabular figures, like a price ticket. Product names and sentences use the system text face. No font file is shipped. Sizes: 64 for the day's count, 56 for the month's loss, 34 for a date, 17 for names, 14 for supporting text.

**Colour, with meaning.** Steel background, white labels, ink text. Date blue: a batch with time left, and nothing else. Sticker yellow: a markdown, always with ink on it; as text on white it becomes a dark amber so it stays readable. Pull red: past its date, written off, or deleted. The one filled button of a screen is ink, except Mark down (yellow) and Pull (red), which take the colour of what they record. Light and dark are both defined in `src/ui/palette.ts` and held to 4.5:1 for text and 3:1 for shapes by `tests/palette.test.mjs`.

**Shape and density.** Labels have 10 pt corners; aisle markers are small ink blocks with a rail running from them; stickers are round. Rows are tall (at least 64 pt) because they are tapped while walking. Targets are 48 pt or more.

**Icons.** `@foundry/icons` only, regular weight, outline; bold on the active tab. One symbol per meaning: tag for a first markdown, timer for the final one, the refuse bin for a pull, the check mark for in date and sold out. Every state is a symbol, a word and a colour together.

**Imagery.** None beyond the app icon: a white shelf label with a yellow sticker carrying two clock hands, on ink. No illustration, no photographs.

**Motion.** A pressed button dips slightly; nothing else moves. There is no animation to reduce, so reduced motion changes nothing. Haptics: a tick on a key or a changed choice, a success pulse on a saved batch or entry, none on errors.

**Important states.** First run (no sections): one empty state with one action. Nothing due: the next day with jobs is named. A batch past its date: red band, Pull as the filled button. A closed batch: grey band, entries listed, only Delete and undo of the last entry; it is reached from Losses, under Closed this month. Pulling fewer units than are left asks first, because it closes the batch. Unreadable saved data: a red label on Walk that says nothing was changed and offers Start empty. Device refuses a write: an alert, and the screen keeps showing what is saved.

**Platform differences.** Native stack and tab bar on both. The date keypad is the app's own on both, so the keys are the same size everywhere; price and count fields use the system number pad. Alerts and the share sheet are the system's.

**Voice of the notes.** Someone who has worked a shop floor: short, dry, exact numbers, no cheer, no blame. Do: "Sticker gun out. 4 batches due, Dairy cooler first." Don't: "Time to check your dates!", emoji, guilt, urgency that is not in the log. Three kinds, each with six lines in `src/domain/nudges.ts`: mornings with dates due (two pools, with and without a pull), last month's losses on the first of the month, and one note when the log has no open batch. What makes them worth having: each states a count and a place from the user's own log that is true at the moment it is delivered, because the log cannot change while the app is closed. They go out between 6 and 11 in the morning and say nothing about how the shop's day is going. Morning notes thin out (next day, two days later, four days later) and then stop; a line is never heard twice running. The lines have not been read by anyone but their author.

**Differences from the closest Foundry apps** (ColdHold and Pricerung from their READMEs and store text, Furrowlot from its code; none from side-by-side screens):

- _ColdHold_ (temperature log): a board of units with a thermometer scale per row and a keypad for a temperature. Shelfdue has no scale or board; its rows are dated labels and its keypad types a date that is read back as a weekday.
- _Furrowlot_ (harvest log): paper and soil colours, a ledger serif and fixed-width stamps, beds drawn to scale, a weight keypad. Shelfdue is steel and white with a condensed ticket face, has no drawn plan, and its chart is bars on a rail.
- _Pricerung_ (price book): suppliers compared per usable unit. Shelfdue compares nothing; it queues work by date.

They differ in hierarchy (one count of jobs, not a total or a comparison), composition (label rows under aisle markers), typography (condensed ticket face), shape (round stickers on soft-cornered labels) and interaction (date keypad with read-back, stay-for-the-next-one saving).

**Unconventional choice.** No calendar picker anywhere. A date picker needs several precise taps and scrolls; the digits are already printed on the pack.

**Anti-patterns.** A generic list with a red badge count. Traffic-light dots without words. A calendar grid. A barcode scanner as the only way in. Charts with no figures on them. Confetti for a finished walk.

**Performance budgets (not measured).** Cold start to a usable Walk: under 2 s on the slowest supported phone, because storage is read synchronously before the first frame. Key press to digit shown: under 100 ms. Walk and Shelf with 500 open batches: no dropped frames while scrolling (Shelf uses FlashList; Walk is a plain list of today's jobs only). Download size: under 30 MB.

**Review prompt.** Completion event: a batch closed (sold out or pulled). The shared `@foundry/review-request` budget applies (three completions on three days, one attempt per version and per 120 days). It is asked only when the Walk tab comes to rest, never on a form.

**Unvalidated.** Everything above. In particular: whether the condensed face is available and legible on all supported Android phones, whether twelve keys plus the read-back fit above the fold on a small phone, and whether "first" and "final" markdown match how shops talk.
