# Sudoku Offline: Gridwell — proposed individual design

**Status: prototype brief, first bespoke build in progress. Assumptions are unvalidated.**

- **Composition:** timer, difficulty and mistake count sit above the board; the 9×9 grid takes the width; tools (Undo, Erase, Notes, Hint) and a large two-row 1–9 keypad sit under the thumb. A pause card replaces the board while the clock is stopped. A completion card replaces the tools when solved.
- **Typography:** serif digits (Georgia / Android serif) on warm paper; givens bold graphite, entries blue pencil, mistakes red pencil and underlined (shape plus colour), pencil notes small and faint.
- **Interaction:** tap cell, tap number. Notes mode toggles the pad and switches entries to pencil marks. The selected cell's row, column, box and matching digits are tinted. Hint fills the selected cell if it needs help, otherwise the first wrong or empty cell. Pause stops the clock and locks the board; leaving the app pauses automatically. New puzzle asks before replacing progress.
- **Visual anchor:** the newsprint grid itself; the paper sheet, heavy outer rule and three-by-three heavy rules make the app recognizable without its name or accent colour.
- **Information architecture:** one screen for play, one for local solve history. History shows total solved, a four-card difficulty breakdown (best time, solve count, average) and recent solves with date, mistakes and hints; it never syncs or uploads your solves.
- **States:** loading (puzzle symbol and one line), in progress, paused (locked card with Resume), completed (card with time, mistakes, hints, best), empty history (symbol, one line, primary action). Offline is the default, not an error state. A corrupt saved game is preserved under a separate key, not overwritten silently.
- **Original icon/imagery:** a 3×3 ink grid with two graphite givens and a blue-pencil centre digit, drawn as vector source in `assets/icon.svg` and exported PNGs. No raster stock art or third-party icon pack.
- **Motion:** calm, state-driven only. Haptics on selection changes and solved puzzles; no decorative motion that ignores reduced-motion settings.

- **Audience:** Puzzle players who want sudoku without Wi-Fi or ads.
- **Job and success:** Play original sudoku offline and keep a solve history. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Pencil-on-newsprint grid; the board is the whole screen, controls sit under the thumb.
- **What the shared renderer cannot do:** Playable generator with unique-solution boards, notes, undo, hints, pause, mistake checking and per-difficulty history.
- **First useful action:** Enter a digit on the daily puzzle.
- **Measurable UX targets:** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB; every essential text role ≥ 4.5:1 contrast in both themes (verified by test).
- **Accessibility:** Dynamic Type for labels and status; VoiceOver/TalkBack labels for every cell (row, column, value/state) and control; 44pt/48dp touch targets (including two-row keypad on narrow phones); status uses icon + number/word + colour; WCAG contrast in light and dark; RTL-aware chevron and numerals; reduced motion respected.
- **Budget:** verified now: typecheck, domain/theme tests, and iOS + Android Hermes bundle export. Still to measure on signed builds: cold launch, input latency, frame drops, peak memory, download size.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, 9-across 30px keypads, hidden timer while playing, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "sudoku offline" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion. This build differs from compound Foundry tools (Countdown, Medication) by being a dense tactile game board rather than a list/form, and from sibling prototypes by replacing generic record cards with a playable grid, pencil-ink states and thumb keypad.
