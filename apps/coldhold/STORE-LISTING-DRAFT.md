# ColdHold store listing

ColdHold is on the App Store since 13 December 2026 (App Store ID 6843360735). It is not on Google Play.

## Where the listing lives

- Text: one file per App Store language in `store/listing/`; `en-US.json` is the source. `store.config.js` puts them together.
  `store/listing-play/` has the languages only Google Play lists. `tests/listings.test.mjs` checks every file.
- Google Play: `store/play.json` (English) and `store-locales.cjs`, both made from the same files. Play has no keyword field; the
  keywords in `store/listing-play/` are ready for the day Apple adds those languages.
- Screenshots: `store/shots.json` (screens and captions), made as described in `docs/PUBLISH-IOS.md`, section 3.
- Languages: the app has 71. The App Store takes 50 (all used; 11 were added on 31 March 2026). Google Play takes every app
  language except Odia and Uzbek. Uzbek is the only one without a listing in either store.
- Category: Productivity, then Business. Free, no in-app purchases, no ads. Age rating 4+.
- Privacy policy: <https://runlumi.app/apps/coldhold/privacy/>. Support: <https://runlumi.app/apps/coldhold/support/>.

## What the text may say

- It is a log of what the user enters. Limits are the user's; suggested values are common references to confirm with the local
  food code.
- No claim of inspection readiness, health-code compliance, HACCP, certification, or sensor or IoT features.
- No mention of subscriptions, Pro or purchases.
- Reminders are local notifications. No push token.

## Privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose Analytics. Data Used to
  Track You: none.
- Google Play Data safety: App interactions; Device or other IDs. Collected, not shared, encrypted in transit, purpose
  Analytics. Can be turned off in Settings.
- Usage statistics are anonymous counts (app opens, session length, features used), on until turned off in Settings
  (`docs/TELEMETRY.md`). Records stay on the device. Files leave it only when the user exports one and picks where it goes.
