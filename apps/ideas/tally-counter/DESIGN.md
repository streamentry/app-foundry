# Tally Counter: Clicktick — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Anyone counting people, laps, reps or stock by hand.
- **Job and success:** Count several things at once with one tap each. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Mechanical clicker: whole-tile tap targets, a satisfying detent haptic per count.
- **What the shared renderer cannot do:** Whole-tile tap, volume-button counting, widgets and a count history.
- **First useful action:** Add counter.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "tally counter" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
