# Workout Log: Setbook — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Lifters who want fast set logging without an account.
- **Job and success:** Log sets, reps and weight in the gym and see progress. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Chalkboard logbook: big steppers for weight and reps, previous set ghosted beside it.
- **What the shared renderer cannot do:** Templates, steppers that prefill last session, rest timer, per-exercise progress chart.
- **First useful action:** Log set.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "gym workout log" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
