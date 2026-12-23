# Pricerung: QA record

2026-12-23, launch-factory. **Not release-ready. No screen has been seen running.** `QA-checklist.md` is unscored for that reason.

## Done

- Unit tests for packs, prices, ranking, whole cases, orders, storage, backup, CSV, nudges, settings and contrast.
- Two passes by a separate reviewer agent, code only. The first found 22 defects, the second 14 more. All were changed, with tests where the logic is testable. The second set of fixes has not been reviewed again.
- Storage: the reviewer ran 45,000 random sequences with injected write failures on the version before the last fixes and found no lost data. The cleanup and erase code added after that is covered by unit tests only.
- iOS and Android JavaScript bundles build. Results for the committed code are in the pull request.

## Not done

The simulator tools refused this unattended run ("require an attended session"), and no other route was used.

- [ ] Look at every screen: light, dark, small phone, large text, iPad
- [ ] Main flow by hand: add item, two prices, need, order, share, backup, restore
- [ ] Form sheets with the keyboard open; `router.back()` followed by `push` after adding an item
- [ ] Notification: permission, delivery, tap when closed, tap over an open sheet
- [ ] VoiceOver and TalkBack
- [ ] Android build and run
- [ ] Physical iPhone and Android phone, and the budgets in `DESIGN.md`
- [ ] Five target users, and the comparison with rivals on the same invoices
- [ ] Human review of the nudge lines
- [ ] Store screenshots
- [ ] Privacy and support pages under `site/src/pages/pricerung/`
