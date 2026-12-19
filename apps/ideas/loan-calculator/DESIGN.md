# Loan Calculator: Payline — proposed individual design

**Status: prototype brief. Assumptions are unvalidated.**

- **Audience:** Borrowers comparing a car, personal or home loan.
- **Job and success:** See the monthly payment and total interest for a loan. Success = the first useful action within 10 seconds of a cold launch, offline.
- **Thesis:** A ledger page: payment big, interest-vs-principal bar, schedule below.
- **What the shared renderer cannot do:** Amortization schedule, extra-payment scenarios, side-by-side compare. Estimates only, not financial advice.
- **First useful action:** Calculate.
- **Budgets (to measure on signed builds):** cold launch to first action < 1.5 s on the slowest supported device; input feedback < 100 ms; no dropped frames in the primary interaction; download < 30 MB.
- **States:** empty (symbol, one line, one action), in progress, completed, error with recovery; offline is the default, not an error state.
- **Accessibility:** Dynamic Type, VoiceOver/TalkBack labels, 44pt/48dp targets, WCAG contrast in light and dark, RTL, reduced motion.
- **Anti-patterns:** ads walls, fake urgency, account prompts, paywalls (launches free), template forms on the primary screen, claims the app cannot back.
- **Distinctness:** compare with the top 3 search results for "loan calculator" and with other Foundry apps on hierarchy, composition, typography, shape, imagery and motion before promotion.
