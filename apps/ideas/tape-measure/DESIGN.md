# Ruler & Tape Measure: Inchly — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** DIYers and shoppers who need quick sizes and want to keep them.
- **Job and success:** Measure things and keep a named list of sizes. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Blueprint paper: an on-screen ruler with true-scale ticks and a dimension list.
- **What the shared renderer cannot do:** True-scale on-screen ruler and AR measuring (ARKit / ARCore), accuracy stated honestly.
- **First useful action:** Save size.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "tape measure" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
