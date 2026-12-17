# Meditation Timer: Stillbell — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** People who sit unguided and want a plain bell timer.
- **Job and success:** Time a sit with bells and keep a practice log. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** A single slow ring and a bell; nothing else on screen while a sit runs.
- **What the shared renderer cannot do:** Interval bells, background audio, streak calendar, optional Apple Health mindful minutes.
- **First useful action:** Log sit.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "meditation timer" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
