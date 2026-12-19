# Flipdeck — design brief

**Store title:** Offline Flashcards: Flipdeck · **Bundle:** `app.runlumi.tiniapps.flipdeck` · free, offline, no account.
Origin: ASO cohort rank 3 (`docs/research/2026-12-13-offline-aso-top20.md`), keyword `offline flashcards`.
Replaces the prototype `apps/ideas/offline-flashcards` as the store product.

## Audience and accessibility

Students and language learners, teenagers to adults, studying in short bursts (commute, queue, before bed), often
offline. Large type for the card, 48 pt grade buttons, Dynamic Type everywhere, VoiceOver reads the front and, once
shown, the answer. Every grade is colour plus symbol plus word. No motion to reduce. Above 1.3× font scale the grade buttons stack
full-width; card text caps at 2×, captions at 1.5×, the hero count at 1.2×. Revealing the answer announces it.

Languages (since 1.0.2): the interface, alerts and spoken labels follow the device language in 34 languages (typed
table in `src/i18n/`, plural phrases written per language, Western digits). Arabic and Hebrew mirror rows; card text
is the user's own and is never translated or inflected (deck names sit in quotes or at a phrase edge).

## Job and success

Open, see how many cards are due, study them, close. Success: a session starts in two taps, never shows a card the
user has already mastered today, and never loses a card or a review.

## Thesis

**An index card.** Cool blue-white paper, navy ink, one indigo accent, serif for the card text like printed cards,
and three quiet grade colours. The home screen is a count and a Study button; everything else is a list of decks.
Competitors lead with ads, subscriptions, AI-generated decks and social sets; Flipdeck is your own cards and a
schedule.

## Information architecture and primary interaction

Home: Flipdeck title, New deck and Settings icons, hero (cards due, streak, Study), deck list. Deck: due count,
Study, Add card, Paste, card list; header icons rename, share, delete. Study: progress bar, the card, Show answer,
then Again / Good / Easy with the next interval under each. An Undo icon in the Study header (and an Undo button on the done screen) reverses the last grade. Card and Paste are modal sheets. Interaction: tap the
card (or Show answer) to flip, tap a grade to move on.

## Composition, typography, colour, shape

- Hero: indigo card with a 76 pt count. The study card is a 28 pt-radius sheet, 300 pt tall, centred on the screen.
- Card text: Georgia / serif 32 pt front, 28 pt indigo answer. UI text: Avenir Next / sans-serif-medium, system sizes.
- Light: bg #EEF1F8, card #FFFFFF, ink #14213D, accent #3B4BC0, again #A8261E, good #1B6B3F, easy #0B5F80.
  Dark: bg #0F1424, card #19203A, ink #E8ECFA, accent #A5B1FF, again #FFB3AB, good #8EDBA8, easy #8FD0EA.
  All text pairs ≥ 4.5:1 (`tests/palette.test.mjs`).
- Grades: Again (undo icon, red), Good (check, green), Easy (bolt, blue), each with its next interval.

## Imagery and icons

`@foundry/icons` only: card, add, list, play, reveal, flame, done, undo, bolt, settings, edit, share, delete. App icon:
two stacked index cards on indigo, the front with a title bar and three text lines. No illustrations or stock imagery.

## Motion and haptics

No decorative animation (the card flips by revealing the answer in place). Success haptic when a card is saved and
when a session finishes; none per grade tap (too frequent) and none on errors.

## States

- First launch: a card icon in a tinted circle, "No decks yet", New deck.
- Empty deck: "No cards yet", Add a card or paste a list.
- Nothing due: the hero hides Study and shows a calendar symbol with "Next: N cards tomorrow / in N days"; the deck rows
  show a check. Study's "Nothing due" screen shows the same line.
- New-card limit: counted per calendar day (cards first graded today), not per session. Every count on Home, deck rows
  and the deck header equals what Study serves.
- Paste: cards whose front already exists in the deck (or earlier in the paste) are skipped and counted. A preview
  shows the first four cards split into front and back, plus "+ N more", before Add.
- Deck rows: a leading status symbol plus a word chip — open circle "New", play "Due", calendar "3d" (spoken
  "due in 3 days"); never colour alone.
- Search (decks of 8+ cards): matches front or back, every word, case- and accent-insensitive; a count line
  ("3 of 240 cards"), and a designed "No cards match" state with a search symbol.
- Session done: check, review count, remembered count, streak, Back.
- Saved data unreadable: ignored (not overwritten until the user changes something); the app starts empty.
- Limits: 100 decks and 2000 cards, with a clear message.

## Platform differences

iOS: Avenir Next, Georgia, SF Symbols, modal sheets, system share sheet. Android: sans-serif-medium, serif,
Material Symbols, system share sheet. iPad: the study card stays centred at its natural width.

## Anti-patterns

No AI card generation, ready-made decks, accounts, sync, social sharing, ads, streak pressure or paywalls. Streak is a
quiet line, never a modal or a notification.

## Differences from the closest Foundry apps and competitors

Versus Foundry's other apps (forms and lists): one hero count, a study view with a large serif card and three graded
buttons, bulk paste. Versus Anki/Quizlet/Brainscape: no accounts, sync or store of public sets; hierarchy is the
due count, composition is a single large card, typography is serif card text on sans UI, colour is an indigo index
card, interaction is flip-and-grade.

## Performance budgets

Targets for signed release builds.

```json
{ "coldLaunchToFirstUsableActionMs": 1500, "inputFeedbackMs": 100, "slowFramesPct": 2, "peakMemoryMB": 220, "downloadSizeMB": 25 }
```
