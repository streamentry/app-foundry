# Flashcards Offline: Cardwise — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Students and language learners studying without a signal.
- **Job and success:** Make decks and review due cards on a spaced schedule. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Index-card stack with a physical flip; one card at a time, grade with a thumb swipe.
- **What the shared renderer cannot do:** Spaced-repetition scheduler, decks, CSV import and a due-today review queue.
- **First useful action:** Add card.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "flashcards" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
