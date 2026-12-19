# HoistLog store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted. The app is free.**

## Identity

- Publisher: Tini Apps
- Home-screen name: HoistLog (internal codename, needs originality check)
- App Store name: **HoistLog: Elevator Route Log** (28 characters)
- Subtitle: Unit tasks due & findings (25 characters)
- Bundle / package ID: `app.runlumi.tiniapps.hoistlog` (availability not checked)
- Category: Productivity (candidate; alternative Business)
- Privacy policy: <https://runlumi.app/apps/hoistlog/privacy/>
- Support: <https://runlumi.app/apps/hoistlog/support/>
- Price: free, no in-app purchases (target price is an unvalidated hypothesis, see README)

## Description draft

See `store.config.js` for the exact text. Summary: route view by building, hoistway stack of task cells with status
words, user-set task templates and intervals, fast visit logging, findings kept open until closed, optional monthly
local summary, CSV export and backup. No account; records stay on the device.

Scope statement included in the listing: records what the user enters and does date arithmetic; not an inspection,
code-compliance or safety tool; starter names and intervals are editable; do not store door or lockbox codes.

## Data safety and privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
- Google Play Data safety: App activity: App interactions; Device or other IDs. Collected, not shared, encrypted in transit, purpose Analytics. Can be turned off in Settings.
- Usage statistics: the app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to you, not used for tracking. On until turned off in Settings (docs/TELEMETRY.md). Records stay on the device.
- Notifications are local only; no push token is created.

## Outstanding before submission (human)

- [ ] Name and trademark check; confirm no elevator manufacturer or authority marks in UI, icon or screenshots.
- [ ] Deploy the HoistLog site pages.
- [ ] Convert `assets/*.svg` to PNG and review the icon in both themes.
- [ ] Screenshots (iPhone, iPad, Android phone) from a real build with generic sample data.
- [ ] Device QA in `QA.md`, including VoiceOver and TalkBack and the largest text size.
- [ ] Independent review and explicit authorization per `docs/RELEASE.md`.
