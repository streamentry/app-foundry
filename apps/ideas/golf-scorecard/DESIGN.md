# Golf Scorecard: Parline — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Casual golfers who want a scorecard without GPS paywalls.
- **Job and success:** Keep hole-by-hole scores for a round and see past rounds. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Pencil scorecard grid in landscape for up to four players; totals always visible.
- **What the shared renderer cannot do:** Per-hole grid for 1–4 players, putts and fairways, round history. No GPS or handicap claims.
- **First useful action:** Add round.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "golf scorecard" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
