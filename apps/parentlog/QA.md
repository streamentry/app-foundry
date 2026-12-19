# ParentLog QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, and with reduce motion on and off. Nothing below has been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/parentlog`: late-minute and grace maths, outcomes (on time, late, missed, cancelled), half-up
  shares and balance to the cent, the reimbursement machine (every valid and invalid step), revisions and no-op edits,
  withdraw rules, never-reused entry numbers, week strip and filters, CSV escaping, backup round-trip and rejection of
  tampered files, report escaping, decimal input, palette contrast.
- `npm run typecheck -w @foundry/parentlog`, `npx --no-install eslint apps/parentlog`,
  `node scripts/check-pro-vertical-apps.mjs parentlog`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states
- [ ] Clean install: Home shows "A quiet record" with Other parent, Child and Start/Skip. Adding "A,B" is rejected;
      adding a duplicate or a seventh child is rejected. Skip goes straight to Home.
- [ ] Empty Home shows the history symbol, "Nothing logged yet" and one Log button (no pinned footer yet).
- [ ] After the first entry the Log button is pinned at the bottom and the empty card is gone.
- [ ] Filter to Late with no late handovers: "Nothing matches" with Show all.
- [ ] Simulate an unreadable database: Home shows "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network prompt appears at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.

### Handover
- [ ] Log, Handover, Save with defaults reads "On time". Scheduled 12 minutes earlier previews "12 min late" and saves LATE.
- [ ] With Grace 10: 10 minutes late reads On time; 11 reads late. Grace 0 until set.
- [ ] Missed: no actual time field; saves as Missed with the red symbol and the word, and no success haptic.
- [ ] Cancelled: asks who cancelled; Save is refused until chosen. Cancelled ahead shows the word and a close symbol.
- [ ] Time zone: change the device time zone, reopen an old entry: it shows the original local time.
- [ ] Saving fast with two taps creates one entry.
- [ ] After one handover, a new handover shows "From your last handover" with its place, children and scheduled clock
      time on today; actual time is now and the result is Happened. Withdraw that handover: the next form uses the one
      before it. With no handovers, no line and empty fields.
- [ ] Change a field on any form and swipe down: "Discard changes?" appears; Keep editing stays, Discard closes. An
      untouched form (including a pre-filled handover) closes without asking. Save never asks.

### Incident, expense and note
- [ ] Incident with 501 characters is stopped at 500; empty text is rejected. Category chips announce selection.
- [ ] Expense 123.45 at 50 percent shows "Other parent $61.73, you $61.72" in the preview and the same on the entry.
- [ ] Amount "-5", "1.234" and an empty share are rejected with a message. No share is pre-filled until one is saved in Settings.
- [ ] Comma-decimal device (for example German): "12,50" and "62,5" are accepted; figures show a comma; CSV and PDF keep ".".
- [ ] Balance on Home: me paid 100.00 at 50 percent gives +50.00; other paid 30.01 at 40 percent gives -18.01. Total matches a hand total.
- [ ] Note saves the time automatically.

### Reimbursement and revisions
- [ ] Expense detail offers only the steps allowed from its status. Each asks first. Requested offers Settled and Disputed.
- [ ] Settled and waived expenses leave the balance; amount, payer and share fields are disabled with a message.
- [ ] Disputed stays in the balance and Shared expenses shows a "disputed" line with the warning symbol.
- [ ] Edit an entry, change one field: History shows "Revision 1" with Was and Now. The original values remain readable.
- [ ] Save an edit with no change: no revision is added.
- [ ] Withdraw needs a reason and a confirmation; the entry stays, struck through with "Withdrawn", and leaves totals and the week strip.
- [ ] A withdrawn entry has no Edit action.

### Week strip, filters and sharing
- [ ] Week strip shows seven days, oldest first, a symbol per worst state, and tapping a day filters the timeline; tapping again clears it.
- [ ] At the largest text size the week strip wraps to two rows and nothing is cut off.
- [ ] Late filter lists late and missed handovers across all dates, newest first.
- [ ] The 30-day line under the week strip shows symbol, number and word for each non-zero outcome, ignores withdrawn
      entries, is hidden with no handovers in 30 days, and tapping it selects Late.
- [ ] Share icon: choose a range; Share PDF opens the share sheet. The PDF lists entries in time order, revision marks,
      withdrawn reasons, the expense table, the balance and the footer text. A note with "<b>" and "&" renders as text.
- [ ] Nothing is marked as shared after the share sheet closes.

### Files and settings
- [ ] Export CSV opens the share sheet; a place named "=1+1" appears as "'=1+1".
- [ ] Save backup then Restore backup replaces records after confirmation. A tampered or wrong file is rejected with nothing changed.
- [ ] Delete all asks twice; afterwards Home shows first-run setup and entry numbers start at 1.
- [ ] Currency cannot be changed once an expense exists. Privacy and Support open the Tini Apps pages.
- [ ] Settings shows "A personal record. Not legal advice." once.

### Motion, accessibility and layout
- [ ] A new entry fades and slides in over about 160 ms; with Reduce Motion it appears instantly. The week symbol pops in.
- [ ] VoiceOver and TalkBack read every control with a label; status reads its word; amounts read as currency.
- [ ] With VoiceOver/TalkBack on, saving announces the result ("Handover saved, 12 min late", "Expense saved, $123.45,
      their share $61.73", "Note updated").
- [ ] Targets are at least 44pt on iOS and 48dp on Android. RTL moves the spine to the trailing side.
- [ ] No state is conveyed by colour alone. Red appears only for Missed.
- [ ] Footers stay above the keyboard on every form.
- [ ] App lock is not built; confirm no lock UI is shown.
