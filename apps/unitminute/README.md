# UnitMinute

A session timer and unit calculator for therapists in small or solo practices, plus a tracker for denied claims and the
appeal dates the user sets. Rank 5 of the life-admin cohort (`docs/research/2026-12-05-life-admin-cohort.md`).

**Scope disclaimer.** UnitMinute does arithmetic and keeps records. It is not billing, coding, clinical, legal or tax
advice, and it does not check a claim against any payer's rules. The only rule it ships is the Medicare 8-minute rule
arithmetic as published in the CMS Medicare Claims Processing Manual, Pub. 100-04, Ch. 5, section 20.2, shown on screen
with that source and the words "Your payer may differ". It never claims that anything is approved, certified or
compliant. Service codes are typed by the user; no code list, fee schedule or payer rule is shipped. The app stores a
short client code only (for example "JD-04"), never a name, date of birth or diagnosis, and says so in the field help.

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$59/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few months
of store analytics.

## What is in it

- **Today:** a client code (recent codes as chips), one large dial, and the user's service labels as 48pt pills. The
  ring is 60 bars; one lap is 15 minutes (a bar is 15 seconds) with a tick at the 8-minute position. The centre shows
  timed minutes and units. Tap a pill to start timing it; tapping another stops the first and starts the second. Pause,
  Resume and Finish are one tap. The start time is stored, so the timer survives a restart. No background tracking.
- **Units:** `T` is the sum of minutes of timed segments. Total units = `floor((T + 7) / 15)`. Each timed code first gets
  `floor(minutes / 15)`. Leftover units go one each to the largest remainders (`minutes mod 15`). If remainders tie
  across the cut, the screen says "Tie — you choose" and the user picks. Untimed labels count one unit each per session
  and are listed separately. Every step is shown as a line of arithmetic.
- **Session states:** RUNNING, PAUSED, FINISHED (minutes confirmed, editable), LOGGED (read-only). A correction makes an
  amended copy with a reason; the original stays logged. A segment left running over 12 hours is not counted until its
  minutes are edited.
- **Claims:** date of service, client code, payer label, amount (integer cents), submitted date. SUBMITTED to PAID or
  DENIED; DENIED to APPEALED; APPEALED to PAID or UPHELD; DENIED or UPHELD to WRITTEN_OFF (reason required). The denial
  reason is free text, the appeal-by date is entered by the user, days left are local calendar days. Outstanding is the
  sum of DENIED and APPEALED amounts.
- **Share:** PDF day sheet (sessions, minutes, working, rule source) and one CSV of sessions, service lines and claims
  (formula-injection safe). Settings has service labels, currency, CSV, JSON backup and restore (whole file validated,
  malformed or oversized files rejected), delete all with two confirmations, and privacy and support links.

## Recent UX improvement (2026-12-16)

- **Claims** now has search over client code, payer, service/submitted/appeal dates, denial or write-off notes,
  amount text and status word, plus status chips All / Submitted / Paid / Denied / Appealed / Upheld / Written off,
  a live Showing X of Y claims count, Clear and a No matching claims state. Pure `filterClaims` in
  `src/domain/claims.ts` is covered by tests.
- Market comparison (from `DESIGN.md`): EMR practice-management suites let billers filter denied and appealed claims;
  a wall-clock + sticky-note workflow has no index at all. UnitMinute keeps the one-hand timer dial while making its
  1,500-claim tracker searchable for follow-up and appeal dates.

## Improvements (2026-12-19)

- Today shows the minutes to the next unit under the dial and, between sessions, a day summary (sessions, timed
  minutes, units; a session waiting on a tie choice is counted apart). Claims shows how many appeal dates you set have
  passed or fall within 7 days. Screen readers hear service starts, pause, finish and each new timed unit.
- App Store: numbered App Review answers and 21 translated listings (`store-locales.cjs`; the app screens stay in
  English and every listing says so). App Store Connect app 6849240539.

## Rules for numbers

Minutes are whole integers; a segment's minutes are `floor(elapsed seconds / 60)` and can be edited before logging. Claim
money is integer cents, parsed strictly (comma-decimal locales supported, display follows the device, storage and CSV use
"."). Session numbers (S-0001) come from a counter that only goes up: a discarded session's number is skipped, and a
restore keeps the larger of the current and the backup counter.

Interpretation notes: a timed code used in several segments is added together before the rule is applied. An untimed
label counts once per session however often it is tapped.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL,
foreign keys, `user_version`, parameterized statements; every state move reads the stored row inside the transaction and
applies the pure domain move). `src/services` holds PDF share and file export. `app/` holds the expo-router screens.

## Run and test

```sh
npm run ios -w @foundry/unitminute
npm test -w @foundry/unitminute
npm run typecheck -w @foundry/unitminute
./node_modules/.bin/eslint apps/unitminute
node scripts/check-pro-vertical-apps.mjs unitminute
```

## Differences from existing apps

- CabQuote's visit timer is a side feature that writes a labor line. In UnitMinute the dial and the units are the
  screen (hierarchy), a circular dial with a service rail replaces a list and total bar (composition), the centre figure
  is oversized and tabular with monospaced working lines (typography), and the ring runs live with a threshold tick that
  pulses once and gives a selection haptic (motion).
- Hours Left tracks a retainer balance; UnitMinute does unit arithmetic per session.
