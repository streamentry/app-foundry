# Chess Clock: Duelclock — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Chess and board-game players who need a fair turn clock.
- **Job and success:** Run a two-player clock with increments and keep results. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Two halves of the phone facing each player; tap your half to pass the turn.
- **What the shared renderer cannot do:** Split-screen clock with Fischer and delay increments, multi-player rotation, keep-awake.
- **First useful action:** Log game.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "chess clock" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
