# Sudoku Offline: Gridwell — proposed individual design

**Status: prototype brief, first bespoke build in progress. Assumptions are unvalidated.**

- **Composition:** timer and difficulty above the board; the board takes the width; tools (Undo, Erase, Notes) then a single 1–9 row sit under the thumb. A completion card replaces the tools when solved.
- **Typography:** serif digits (Georgia / Android serif) on warm paper; givens bold graphite, entries blue pencil, mistakes red pencil and underlined (shape plus colour).
- **Interaction:** tap cell, tap number. Notes mode toggles the pad. The selected cell's row, column, box and matching digits are tinted.

- **Audience:** Puzzle players who want sudoku without Wi-Fi or ads.
- **Job and success:** Play original sudoku offline and keep a solve history. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Pencil-on-newsprint grid; the board is the whole screen, controls sit under the thumb.
- **What the shared renderer cannot do:** Playable generator with unique-solution boards, notes, undo and mistake checking.
- **First useful action:** Log solve.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "sudoku offline" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
