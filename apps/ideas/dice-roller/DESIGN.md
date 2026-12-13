# Dice Roller: Rollstone — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Tabletop and board gamers who lost the dice or need RPG notation.
- **Job and success:** Roll any dice notation and keep the last results. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Felt table with tactile dice; the total lands big, each die stays visible.
- **What the shared renderer cannot do:** Notation parser (NdX+M, advantage), secure random rolls, saved presets and history.
- **First useful action:** Log roll.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "dice roller" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
