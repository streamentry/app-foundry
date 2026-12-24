# Hatchpar: QA record

2026-12-24. **Not release-ready.** The app has not been seen on a simulator or a device. `QA-checklist.md` is unscored.

## Done

- Unit tests for amounts, dates, demand, plans, closing, storage, backup, CSV, nudges, settings and contrast. Results for the committed code are in the pull request.
- Two passes by a separate reviewer agent, code and domain scripts only. See below.
- iOS and Android JavaScript bundles build. No native build was made.
- Site, privacy and support pages: written, built, passing `site:verify`. Not deployed; they go live when the pull request is merged.
- Speed of the plan with 60 items and 3,999 days, in Node on a Mac: 43 ms to start a plan, under 1 ms per typed digit. Not measured on a phone.

## Browser preview, 2026-12-24

The iOS Simulator tool refused this session, so the screens were looked at in a browser through React Native for Web, with stand-ins for storage, notifications, icons, statistics and the review prompt. **This is not device evidence.** It shows layout and flow, not native sheets, fonts, icons, keyboards or gestures. Nothing for it is in the repo.

- 375x812 light: prep board, pan, close, plan, history (sample data). 320x568 dark: prep board, item form, menu, first run.
- 375x667 light, by script on an empty app: add an item, plan, tick, close with leftovers kept and with a sell-out, mixed leftovers, leftovers past the limit, record as binned, history. Amounts matched hand calculations.
- Found and changed: a hint that looked like a typed number, dates that read differently in the US, units split from their number, "Close day" offered on a list for a later day.

## Review findings

First pass: 21 defects. The serious ones, all with tests now:

| Defect | Change |
| --- | --- |
| Carrying leftovers over reset their age, so food past the owner's limit was counted | Each leftover keeps the day its oldest part was made; a mix is asked about, and counts as old when unknown |
| Correcting or deleting a finished day left the open list wrong | The open list is worked out again |
| An item nobody took was suggested as zero for ever | At least one batch when none is on hand |
| "Ran out" filled in a time nobody chose | The time is empty until it is set |
| A close reminder was lost after a plan reminder, and an abandoned plan ended all reminders | The two may follow each other; an old plan no longer blocks |
| A backup made while a record was unreadable could not be restored | The open plan is mended on loading |

Second pass, on those fixes: 16 confirmed fixed, 5 in part, 10 new defects. All ten were changed, the logic ones with tests: "All fresh" was believed when more was left than was made; a half-finished count kept old closing hours; the shared list hid what was still missing; old leftovers were forgotten unless binned before closing; the "ran out" reminder could be lost for a whole run; a plan and a count reminder could arrive on one day. **These last changes were not reviewed again.**

Left as they are: the pitch or date of a finished day cannot be changed (delete it and plan again), and a correction left by swiping back is dropped.

## Not done, blocks release

- [ ] Any run on an iOS simulator, an Android emulator or a device
- [ ] VoiceOver, TalkBack, largest text, landscape, tablet
- [ ] Notifications delivered and tapped; permission declined
- [ ] Files: CSV, backup and restore through the system sheets
- [ ] Performance budgets on the phones named in `DESIGN.md`
- [ ] Five target users, and the comparison with rivals on the same services
- [ ] Human review of the nudge lines
- [ ] Store screenshots
- [ ] Deployed privacy and support pages returning 200
