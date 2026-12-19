# BorderBook store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted. Free app.**

## Identity

- Publisher: Tini Apps
- Home-screen name: BorderBook
- App Store name: **BorderBook: Day Counter** (23 characters)
- Subtitle: Days per place, your rules (26 characters)
- Bundle / package ID: `app.runlumi.tiniapps.borderbook` (availability not checked)
- Category: Travel (candidate; alternative Productivity)
- Price: Free. No in-app purchases, no advertising.
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/borderbook/privacy/>
- Support: <https://runlumi.app/apps/borderbook/support/>
- Keyword hypotheses (unverified volume): day counter, travel days, trip log, days abroad, nomad, expat, rolling window
- Google Play short description: Count days per place against limits you set. Plan a trip first.

## Description draft

BorderBook counts the days you spend in each place, against limits that you set.

- Type each trip: a place, an entry date and an exit date. A trip you are still on counts through today
- Add your own rules: one or more places, a limit in days, and a rolling, calendar-year or fixed window
- Choose which travel days count for each rule: both, arrival only, departure only or neither
- A gauge for each rule shows days used, days left and a status word: within, near limit, at limit or over
- A year band shows one cell per day with a pattern and a two-letter code for each place
- Plan a trip and see each rule's peak days and the first date it would go over, before anything is saved as taken
- Keep a log of foreign account balances by nickname, with the highest balance in each year, converted with exchange
  rates you enter and compared with a threshold you enter
- Share a PDF year summary or a CSV, back up and restore. No account. No location access. Your records stay on your device.

BorderBook ships no limits, thresholds or rates: every figure is one you enter, labelled "you set this". Your own counts.
Not tax, residency or immigration advice.

## Claims to avoid

No residency, visa, tax, tax-treaty, immigration or account-reporting claims or form names. No "compliant", "certified",
"approved" or "official" wording. No country-specific limits, no named rules, no flags. No location tracking, bank links,
AI or cloud claims. No price or savings claims. No competitor names. Competitor screenshots: TODO (human).

## Review notes

Free offline app; no account or demo login needed. To try it: tap Add a rule, name it, choose a place, enter a limit and a
window, Save rule. Tap Add trip, choose that place and dates, Save trip. The gauge shows days used and left. Plan, then
Plan trip, previews a trip against each rule. Balances accepts an account nickname, balances, a rate and a threshold.
Works offline, no location, no notifications, no purchases.

## Privacy label draft (to verify with a human)

App Store: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
Google Play Data safety: App activity (App interactions) and Device or other IDs. Collected, not shared, encrypted in
transit, purpose Analytics. Can be turned off in Settings.
The app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to
you, not used for tracking. Turn it off in Settings. Trips, rules, account nicknames, balances, rates and a threshold are
stored only on the device. The share sheet and file picker are user-initiated.

## Screenshots

TODO: captures of the real build on iPhone and iPad, light and dark: home with two gauges and the year band, a planned
trip preview, balances with the threshold line, the month list at large text.

## Translated App Store listings (2026-12-16)

`store-locales.cjs` holds title, subtitle, promo text, description and keywords for de-DE, fr-FR, es-ES, pt-BR, it and
nl-NL, written natively rather than word for word. Each says the app is in English and keeps the scope note ("not tax,
residency or immigration advice"); none adds a claim the English listing does not make. `scripts/apple-store-metadata.cjs`
checks each locale's lengths. A native speaker has not reviewed them yet. Google Play translations are not done.
