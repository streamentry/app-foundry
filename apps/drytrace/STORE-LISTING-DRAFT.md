# DryTrace store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.** Engineering
candidate only; see `docs/RELEASE.md` for the gates before any submission.

## Identity

- Publisher: Tini Apps
- Home-screen name: DryTrace (internal codename until a human clears originality and trademark)
- App Store name: **DryTrace: Drying Moisture Log** (29 characters)
- Subtitle: Moisture map & daily readings (29 characters)
- Bundle / package ID: `app.runlumi.tiniapps.drytrace` (availability not checked)
- Price: **Free**. No purchases, no account.
- Category: Business (candidate; alternative Productivity)
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/drytrace/privacy/>
- Support: <https://runlumi.app/apps/drytrace/support/>
- Keyword hypotheses (unverified volume): moisture, water damage, drying log, restoration, dehumidifier,
  equipment days, readings, job log
- Google Play short description: Moisture points, daily readings and a drying log on your phone.

## Description draft

DryTrace keeps the daily drying record for a water-damage job: where you read, what you read, and how each
point is moving toward its dry goal.

• Jobs with a loss date, address and your own category and class labels
• Rooms with moisture points: material, location, meter mode and a dry goal from your own reference reading
• A daily readings flow that steps through every point with a large number field and the previous value
• A drying curve for each point and a status written in words: at goal, drying or not read today
• Equipment days counted from the day a unit is placed to the day it is removed, with the formula shown
• A drying log as a PDF or CSV that you share when you choose
• An optional daily reminder at a time you pick
• No account. Your records stay on your device. Free.

DryTrace is a personal record keeper. Readings, goals and dates are what you enter from your own meter. It does
not measure moisture, set drying goals or judge a structure, and it is not an inspection, standards or insurance
document.

## Review notes

Free offline record keeper; no login, server or purchase. To try it: tap Start your first job, enter a name and loss
date, add a room, then Add a moisture point with a dry goal. Open the job and tap Take today's readings. The daily
reminder is a local notification requested only when the switch is turned on.

## Privacy label (to confirm in App Store Connect)

Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
Google Play Data safety: App activity: App interactions; Device or other IDs. Collected, not shared, encrypted in
transit, purpose Analytics. Can be turned off in Settings.
The app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to
you, not used for tracking. On until turned off in Settings (docs/TELEMETRY.md). Records stay on the device; files
leave only through the share sheet when the user taps an export or backup button.

## Screenshots (TODO, from a real build in both themes)

1. Jobs: active job with "4 of 11 points at goal".
2. Job: rooms with point rows, sparklines and status words.
3. Today's readings: large field with previous value.
4. Moisture point history with the goal and edit trail.
5. Equipment days with formulas.
6. The shared PDF drying log.
