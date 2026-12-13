# Birthday Reminder: Candleday — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** People who forget friends' and family birthdays.
- **Job and success:** Keep birthdays with ages and see who is next. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** Upcoming list led by a countdown card for the next birthday, with the age they turn.
- **What the shared renderer cannot do:** Contacts import (on request), local notifications, next-birthday widget, year-less dates.
- **First useful action:** Add birthday.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "birthday reminder" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
