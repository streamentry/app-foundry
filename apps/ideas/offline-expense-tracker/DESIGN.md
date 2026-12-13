# Expense Tracker: Pennyline — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** People who want to log spending without a bank login.
- **Job and success:** Log each expense in seconds and see the month at a glance. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Receipt tape: a keypad-first add sheet and a monthly total that dominates the top.
- **What the shared renderer cannot do:** Keypad entry, monthly category bars, multi-currency per entry, CSV export. Not accounting or tax advice.
- **First useful action:** Add expense.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "expense tracker offline" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
