# Sound Meter: Hushgauge — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Neighbours, parents and workers checking how loud a place is.
- **Job and success:** Read approximate loudness and keep dated readings. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Analogue VU needle with an honest "phone mic, not certified" band under it.
- **What the shared renderer cannot do:** Live microphone level with peak and average, permission at point of need, no recording kept. Not a certified meter.
- **First useful action:** Save reading.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "sound meter" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
