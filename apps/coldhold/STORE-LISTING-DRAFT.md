# ColdHold store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.**

## Identity

- Publisher: Tini Apps
- Home-screen name: ColdHold
- App Store name: **ColdHold: Kitchen Temp Log** (26 characters)
- Subtitle: Fridge, freezer & hot hold log (30 characters)
- Bundle / package ID: `app.runlumi.tiniapps.coldhold` (availability not checked)
- Category: Productivity (candidate; alternative Business)
- Price: **Free**, no in-app purchases, no ads
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/coldhold/privacy/>
- Support: <https://runlumi.app/apps/coldhold/support/>
- Keyword hypotheses (unverified volume): temperature log, fridge, freezer, kitchen, restaurant, hot holding, walk-in,
  checklist, corrective action
- Google Play short description: Log fridge, freezer and hot-holding temperatures, with required corrective actions.

## Description draft

The same text as `store.config.js`. Truthfulness rules for this listing:

- It is a personal log of what the user enters. Limits are the user's; suggested values are common references to confirm
  with the local food code.
- Do not claim inspection readiness, health-code compliance, HACCP, certification, or sensor or IoT features.
- Do not mention subscriptions, Pro, or purchases.
- Recheck reminders are local notifications on the device only.

## Data safety / privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
- Google Play Data safety: App activity: App interactions; Device or other IDs. Collected, not shared, encrypted in transit, purpose Analytics. Can be turned off in Settings.
- Usage statistics: the app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to you, not used for tracking. On until turned off in Settings (docs/TELEMETRY.md). Records stay on the device.
- Notifications: local only; permission requested when the user taps "Recheck in 30 min". No push token.
- Files leave the device only when the user exports and picks a destination in the share sheet.

## Outstanding before submission (owner)

- [ ] Trademark and name search for "ColdHold".
- [ ] Screenshots (6.9" iPhone, 13" iPad, Android phone) from a real build with generic sample units.
- [ ] Device QA in `QA.md`, including VoiceOver/TalkBack, largest text, RTL and a notification run.
- [ ] Deploy the ColdHold pages (`npm run site:deploy`).
- [ ] Owner approval of icon and listing copy. No store product, price or subscription is configured for this free launch.
