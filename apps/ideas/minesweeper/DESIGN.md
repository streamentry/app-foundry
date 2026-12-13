# Minesweeper: Quietfield — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Logic-puzzle players who hate forced 50/50 guesses.
- **Job and success:** Play fair minesweeper boards offline and track best times. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Original field-survey look (not a retro clone): soft tiles, clear flag and chord gestures.
- **What the shared renderer cannot do:** Solver-checked no-guess generator, flag and chord gestures, zoom, best times.
- **First useful action:** Log board.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "minesweeper" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
