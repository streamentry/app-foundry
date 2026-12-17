# App Foundry roadmap

Use the [portfolio ledger](PORTFOLIO.md) for existing capabilities and the [agent contract](../AGENTS.md) for release and commercial policy. These are open milestones.

## Priorities

1. **Audit existing apps first.** For each app, record one complete local task, storage and deletion behavior, permissions, outbound requests and any first-run dependencies. Prioritize blocked work and data loss over new scope.
2. **Prove one workflow.** Start with Ledger Mileage. A driver logs and corrects a trip without coverage, reopens the log and exports a local CSV. Compare time, errors and repeat use with the driver's current log. Keep manual entry free of location permissions.
3. **Expand on evidence.** Apply the checks to each release candidate. Reuse code only after a second app demonstrates the same need. If users cannot finish unaided or see no advantage over the incumbent, fix or narrow the task before expanding. Preserve free-first launches and human review of monetization using store data.

## Offline release checks

- [ ] Use signed iOS and Android builds on physical devices. Start in airplane mode with Wi-Fi off. Deny optional permissions and repeat after force-quit and reboot.
- [ ] Log two synthetic trips, edit one, restart and compare persisted units, totals and exported CSV rows with the fixture. Interrupt a save and verify recovery without duplicate entries.
- [ ] Reconnect with optional services disabled. Inspect outbound requests during launch, use and recovery. Check for delayed uploads and unexpected endpoints. Record build, OS, hardware, setup, fixture, expected and observed results, network evidence and blockers in the app QA checklist. Retest failures before release.
