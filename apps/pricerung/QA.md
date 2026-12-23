# Pricerung: QA record

2026-12-23, launch-factory. **Not release-ready. No screen has been seen running.** `QA-checklist.md` is unscored for that reason.

## Done

- Unit tests for packs, prices, ranking, whole cases, orders, storage, backup, CSV, nudges, settings and contrast.
- Four passes by a separate reviewer agent, code only: 22, 14, 11 and 2 defects. All were changed, with tests where the logic is testable. The fourth pass approved the fixes for the 11. The last two fixes (nudge turns, planning a nudge after recovery) were reviewed in a fifth pass.
- Fifth pass: those two were sound, but 5 other defects were found and changed. Someone opening the app daily never got a price check; a price moved to another supplier showed a false rise; delivered notifications stayed after "Delete all"; the product page and one notification line claimed too much. The first two have tests. A sixth pass on those changes found 1 defect in the first (a held reminder could block one due sooner); changed, with a test, not reviewed again.
- The 11 included a large backup the app would not restore, `2.500` g read as 2.5, and an erase that could leave set-aside data behind.
- Storage: 18 million random steps with injected write failures, damaged data and read errors. No mismatch, and nothing left after a successful erase.
- Site page, privacy and support pages: written, built, passing `site:verify`, and looked at in a browser at desktop and 375 px. **Not deployed**; they go live when the pull request is merged.
- Android release build compiles (arm64, debug-signed, not run on any device or emulator).
- iOS and Android JavaScript bundles build. Results for the committed code are in the pull request.

## Not done

The simulator tools refused all three unattended runs (13:31, 16:31 and 19:30) ("require an attended session"), and no other route was used.

- [ ] Look at every screen: light, dark, small phone, large text, iPad
- [ ] Main flow by hand: add item, two prices, need, order, share, backup, restore
- [ ] Form sheets with the keyboard open; `router.back()` followed by `push` after adding an item
- [ ] Notification: permission, delivery, tap when closed, tap over an open sheet
- [ ] VoiceOver and TalkBack
- [ ] Android: run the build
- [ ] Physical iPhone and Android phone, and the budgets in `DESIGN.md`
- [ ] Five target users, and the comparison with rivals on the same invoices
- [ ] Human review of the nudge lines
- [ ] Store screenshots
- [ ] Deployed privacy and support pages returning 200
- [ ] Double tap on Save, landscape insets, and restoring a very large backup on a phone
