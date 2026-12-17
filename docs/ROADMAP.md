# App Foundry roadmap

Use the [portfolio ledger](PORTFOLIO.md) for existing capabilities and the [agent contract](../AGENTS.md) for release and commercial policy. These are open milestones.

## Long-tail portfolio plan

Target **500 live, maintained apps and games across four Foundries** over a provisional 24–36 months. Count one distinct product once across platforms and locales. Exclude prototypes, retired listings, ports counted elsewhere and reskins. Maintain a shared product ID or cross-reference in each portfolio record.

| Portfolio | Planning allocation |
| --- | ---: |
| Game Foundry | 250 (100 card and board, 100 word and logic, 50 other accessible games for older adults) |
| App Foundry | 150 (100 everyday utilities, 50 professional and field tools) |
| Mac Foundry | 50 |
| Windows Foundry | 50 |

Revisit the mix at **100, 250 and 500** total live products. Start with 60% of effort on distinct search opportunities, 25% on proven winners and 15% on premium professional experiments. Treat these as adjustable budgets. Protect maintenance time first and retain existing product gates.

### First ASO experiments

These are proposals for review. Confirm current listings before editing. Localize for actual search language in each market.

| Product | Candidate or baseline | Test |
| --- | --- | --- |
| ColdHold | “ColdHold: Food Temperature Log” | Keep the task in the title. Test “Log temperatures offline” in the subtitle. |
| Stillbell | “Stillbell: Offline Timer” | Compare with “Meditation Timer: Stillbell”. Keep “meditation” visible in supporting copy. |

### First 90 days and checkpoint decisions

1. **Days 1–30.** Inventory live listings with first availability date, territory, channel, title history and primary intent. Separate launch days 1–7 and 8–14 from days 15–30. Include zero-download days. Keep incomplete windows pending.
2. **Days 31–60.** Compare two full weeks before and after one approved metadata change in one locale, using an unchanged comparable listing to check seasonal effects. Record search impressions, first-time organic downloads, conversion and completion of the core task. Separate paid, browse and referral traffic where available. Treat aggregate lifts as directional evidence. They cannot identify the exact query.
3. **Days 61–90.** Compare mature D7 and D30 return, lifetime revenue estimates per download, actual net proceeds, support hours and contribution after maintenance. Mark unavailable metrics unknown. Retain title changes only when acquisition improves without material loss of activation or retention. Revert harmful changes and extend inconclusive trials.

At each checkpoint report mean and median daily organic first downloads per title in days 15–30 (16 days), by release cohort, store and category. Below 0.3 on average, pause that category and diagnose visibility. From 0.3 to under 1, improve listings. From 1 to under 3, continue limited trials. At 3 or more across two mature cohorts, consider expansion if the median also improves and expected contribution covers upkeep. At 5 or more, prioritize proven titles. Check for displaced installs in sibling products. Judge low-volume professional tools by paid demand and contribution as well. At 500, review what to maintain, combine or retire.

## Priorities

1. **Audit existing apps first.** For each app, record one complete local task, storage and deletion behavior, permissions, outbound requests and any first-run dependencies. Prioritize blocked work and data loss over new scope.
2. **Prove one workflow.** Start with Ledger Mileage. A driver logs and corrects a trip without coverage, reopens the log and exports a local CSV. Compare time, errors and repeat use with the driver's current log. Keep manual entry free of location permissions.
3. **Expand on evidence.** Apply the checks to each release candidate. Reuse code only after a second app demonstrates the same need. If users cannot finish unaided or see no advantage over the incumbent, fix or narrow the task before expanding. Preserve free-first launches and human review of monetization using store data.

## Offline release checks

- [ ] Use signed iOS and Android builds on physical devices. Start in airplane mode with Wi-Fi off. Deny optional permissions and repeat after force-quit and reboot.
- [ ] Log two synthetic trips, edit one, restart and compare persisted units, totals and exported CSV rows with the fixture. Interrupt a save and verify recovery without duplicate entries.
- [ ] Reconnect with optional services disabled. Inspect outbound requests during launch, use and recovery. Check for delayed uploads and unexpected endpoints. Record build, OS, hardware, setup, fixture, expected and observed results, network evidence and blockers in the app QA checklist. Retest failures before release.
