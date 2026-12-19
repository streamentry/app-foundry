# DeskBreak market comparison

Checked 2026-12-18. Every competitor fact comes from the public store page named in its row (US App Store pages fetched with WebFetch; Google Play pages fetched with curl and parsed from the page HTML). Store pages are developer-written and the privacy labels are developer-reported (Apple says it has not verified them). "Not mentioned" means the listing text did not say; it does not prove the feature is absent. "Not verified" means I could not read the value. No app was installed or tested, so nothing here measures real task performance.

## DeskBreak (candidate), from this repository

Source: `apps/deskbreak/App.tsx`, `src/core.ts`, `DESIGN.md`, `store.config.js`, `app.json`.

- Free, no ads, no account, no in-app purchases, offline, English-only UI (`store.config.js` description).
- One-tap guided break of 30 s, 1 min or 3 min. One move at a time with illustration, cue and countdown; Pause, Swap move, End early.
- Six areas (neck, shoulders, hands, eyes, back, ankles). `src/core.ts` defines exactly one move per area, so six moves in total.
- Reminders: chosen days and hours, interval 30/45/60/90/120 min, lunch mute (12-13), meeting pause of 30 min, 60 min or rest of day in one tap.
- 7-day chart, no streaks. Optional haptic taps. No Apple Watch, widget or Wear OS code found.
- Download size about 12 MB on iOS: figure supplied in the task brief, not independently verified here.
- Observation: `app.json` lists Android permissions `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` and `SYSTEM_ALERT_WINDOW`. Confirm they are needed; they sit awkwardly beside an "offline" claim and the Play Data safety form, which now declares anonymous usage statistics (App interactions, Device or other IDs).

## Competitor facts

### iOS (US App Store)

|                              | DeskStretch: Stretch Reminder                                             | deskmo                                                                                        | Stand Up! The Work Break Timer                                                                             | Stretch Reminder & Desk Breaks                                                                      | Moova (Stand Up Reminder)                                                                                               | Stiff: Desk Stretch Reminder                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| URL                          | [id6787983924](https://apps.apple.com/us/app/id6787983924)                | [id6828071707](https://apps.apple.com/us/app/id6828071707)                                    | [id828244687](https://apps.apple.com/us/app/id828244687)                                                   | [id6761479031](https://apps.apple.com/us/app/id6761479031)                                          | [id1518522560](https://apps.apple.com/us/app/id1518522560)                                                              | [id6786705517](https://apps.apple.com/app/id6786705517)                                                              |
| Price                        | Free                                                                      | Free + IAP                                                                                    | Free + IAP                                                                                                 | Free + IAP                                                                                          | Free + IAP                                                                                                              | Free + IAP                                                                                                           |
| IAP / subscription           | None listed                                                               | $5.99/mo, $29.99/yr (3-day trial on yearly); page says a subscription is needed               | Tips $0.99, $1.99, $4.99; sound pack $0.99                                                                 | $2.99/mo, $19.99/yr, $29.99 lifetime; 7-day trial                                                   | Ten "Moova Plus" items from $6.99 to $59.99; 7-day trial mentioned                                                      | $29.99/yr, $59.99 lifetime, plus two "Unlimited access" items at $4.99 and $29.99                                    |
| Ads                          | Yes ("Contains: Advertising")                                             | Not mentioned                                                                                 | Not mentioned in listing                                                                                   | Yes (premium removes)                                                                               | Not stated                                                                                                              | "No ads. Ever." (developer claim)                                                                                    |
| Account                      | None (per description)                                                    | Apple/Google/email sign-in; whether mandatory not stated                                      | Not mentioned                                                                                              | None ("No sign-up needed")                                                                          | Not stated; label lists name, email, user ID                                                                            | Email sign-up exists (v1.4.0 notes); mandatory not stated                                                            |
| Privacy label                | Data Not Collected                                                        | Linked: health and fitness, purchases, email, name, user ID, product interaction, diagnostics | Data Not Collected                                                                                         | Tracking: usage data. Linked: usage data, advertising data                                          | Tracking: identifiers, usage data. Linked: contact info, identifiers, usage, purchases, health and fitness, diagnostics | Linked: health and fitness, name, email, photos or videos, user ID, device ID, product interaction, performance data |
| Size                         | 25.3 MB                                                                   | 131.1 MB                                                                                      | 21.8 MB                                                                                                    | 99.5 MB                                                                                             | 369.4 MB                                                                                                                | 88.2 MB                                                                                                              |
| Rating (count)               | Not enough ratings to show                                                | Not enough ratings to show                                                                    | 4.7 (4.5K)                                                                                                 | Not enough ratings to show                                                                          | 4.8 (1.8K)                                                                                                              | 4.8 (5 ratings)                                                                                                      |
| Last update                  | v1.0.2, "Jul 19" (year not shown)                                         | Not listed                                                                                    | v1.4.1, 03/27/2018                                                                                         | v1.0.16, "5 days ago"                                                                               | v4.21.0, "Nov 24" (year not shown)                                                                                      | v1.6.0, "Dec 9" (year not shown)                                                                                     |
| Languages                    | English only listed (description mentions English and Japanese)           | English                                                                                       | English                                                                                                    | English plus 32 others                                                                              | English                                                                                                                 | English, Dutch, French, German, Italian, Portuguese, Spanish                                                         |
| Guided break without paywall | Described as guided with animation, steps, countdown; no paid tier listed | Not verified (page says subscription needed)                                                  | No guided exercises ("doesn't tell you what exercises")                                                    | Free: neck and shoulder routines (10-30 s). Premium: back, wrist, eyes                              | Not verified                                                                                                            | Yes: 26 free stretches of 41                                                                                         |
| Reminder controls            | Intervals 30/45/60/90/120; work hours; no meeting pause mentioned         | Work hours; skips lunch and days off; intervals not specified; no meeting pause mentioned     | Intervals 5 min to 2 h; schedule/days; location limit; pause incl. Today widget; no meeting-specific pause | Daily 10:00 reminder and streak-rescue reminder; no work hours, interval or meeting pause mentioned | Hourly or custom schedule; work hours and meeting pause not mentioned                                                   | Work days and hours; intervals 30-120; extra "sitting chunks"; no meeting pause mentioned                            |
| Apple Watch                  | Not mentioned                                                             | Not mentioned                                                                                 | Not listed                                                                                                 | Not listed                                                                                          | Yes (watchOS 10.6+)                                                                                                     | Not mentioned                                                                                                        |

Other iOS apps checked (US pages):

|                         | Deskly: Stand Up Reminder                                                      | Stretch Reminder: Desk Timer ("StretchPause")                                   |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| URL                     | [id6759477914](https://apps.apple.com/us/app/id6759477914)                     | [id6771318697](https://apps.apple.com/us/app/stretchpause/id6771318697)         |
| Price / IAP             | Free; Deskly Plus lifetime $4.99                                               | Free; $69.99 Eye Rest (one-time), $34.99/yr Desk Breaks, $6.99/wk Posture Reset |
| Ads / account / privacy | No ads (claim); account not stated; Data Not Collected                         | Ads not mentioned; no account; Data Not Collected                               |
| Size / rating / update  | 147.1 MB; 4.7 from 3 ratings; v1.5 "Nov 15"                                    | 21.4 MB; not enough ratings; v1.1.1 "Aug 19"                                    |
| Free guided break       | Not verified                                                                   | Partly: 25 of 48 stretches, 3 of 8 routines                                     |
| Reminders               | Tone options, overtime mode; work hours, meeting pause, interval not mentioned | Intervals 20/30/45/60/90 inside user work hours; no meeting pause mentioned     |
| Watch                   | Yes (watchOS 11.6+)                                                            | Not mentioned                                                                   |

Selection note: Stand Up! (4.5K ratings) and Moova (1.8K) are the only iOS apps found with rating counts above a handful, so they stand in for "most popular". Search results were not ranked by downloads, and I had no ranking data. Searches surfaced several other small iOS apps (StretchNook, Desk Stretch - Relief & Health, mybackhurts, MoveMint, StandPal) that I did not open.

### Google Play (checked 2026-12-18; pages fetched with curl, not a browser)

|              | Moova: Stand Up & Move More                                                                                       | Stiff: Desk Stretch & Posture                                                               | Stretchly                                                                                  | Move Reminder: Stand Up Timer                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| URL          | [app.stretchminder.android](https://play.google.com/store/apps/details?id=app.stretchminder.android)              | [com.aklavins.stiff](https://play.google.com/store/apps/details?id=com.aklavins.stiff)      | [com.stretchly.breaks](https://play.google.com/store/apps/details?id=com.stretchly.breaks) | [com.smiteq.movereminder](https://play.google.com/store/apps/details?id=com.smiteq.movereminder) |
| Installs     | 50K+                                                                                                              | 100+                                                                                        | 500+                                                                                       | 1K+                                                                                              |
| Rating       | 3.9 (784 reviews)                                                                                                 | Not shown                                                                                   | Not shown                                                                                  | 3.6 (12 ratings)                                                                                 |
| Last update  | Nov 22, 2026                                                                                                      | Dec 18, 2026                                                                                | Jul 29, 2026                                                                               | Dec 16, 2026                                                                                     |
| Ads          | No "Contains ads" label                                                                                           | No label                                                                                    | No label                                                                                   | Contains ads                                                                                     |
| IAP          | Yes; price ranges per item shown on page include $4.99-$79.99 and others up to $159.99 (exact tiers not verified) | Yes; $4.99-$59.99 per item                                                                  | None shown                                                                                 | Not verified (page text was ambiguous)                                                           |
| Data safety  | "No data shared with third parties"; may collect personal info, health and fitness and 3 others                   | "No data shared with third parties"; may collect personal info, financial info and 5 others | No data collected, none shared                                                             | No data collected, none shared                                                                   |
| Size         | Not shown on Play web page                                                                                        | Same                                                                                        | Same                                                                                       | Same                                                                                             |
| Languages    | Not verified                                                                                                      | Not verified                                                                                | Not verified                                                                               | Not verified                                                                                     |
| Guided break | Guided desk exercises shown when the reminder fires; which are free not verified                                  | 41 guided stretches; free daily guided stretches (per Play search snippet and listing text) | Not verified                                                                               | Not verified                                                                                     |
| Reminders    | "Customizable" to schedule; work hours and meeting pause not stated                                               | Work days and hours; intervals 30/45/60/90/120; no meeting pause mentioned                  | Not verified                                                                               | Full-screen alarm style; not verified further                                                    |

The Play market for this niche is thin: of the ten listings from one search, Moova (50K+) is the only one over 1K installs. One other Play app is literally named "Desk Break: Break Reminder" ([com.deskbreak.vn](https://play.google.com/store/apps/details?id=com.deskbreak.vn), 100+ installs, contains ads, no data collected, updated Aug 10, 2026). It is a different product, but the near-identical name is a store-search and trademark risk to review.

## Comparison on the core task

| Dimension                                       | DeskBreak                 | DeskStretch                          | Stiff                   | Moova                          | Stretch Reminder & Desk Breaks | deskmo                              | Stand Up!                          |
| ----------------------------------------------- | ------------------------- | ------------------------------------ | ----------------------- | ------------------------------ | ------------------------------ | ----------------------------------- | ---------------------------------- |
| Start a guided seated break from a free install | Yes, all content free     | Yes (as described)                   | Yes, 26 of 41 stretches | Not verified                   | Partly (neck, shoulders)       | Not verified, subscription required | No guided content                  |
| Break length choice                             | 30 s / 1 / 3 min          | Not mentioned                        | 20-45 s per move        | Not mentioned                  | 10-30 s                        | Not mentioned                       | n/a                                |
| Exercise breadth                                | 6 moves (one per area)    | Grouped by 6 areas, count not stated | 41 (26 free)            | Not stated (multiple routines) | 3 routines per 5 areas         | Not stated                          | none                               |
| Work days and hours                             | Yes                       | Yes                                  | Yes                     | Not mentioned                  | Not mentioned                  | Yes                                 | Yes                                |
| Interval control                                | 30-120                    | 30-120                               | 30-120                  | Hourly or custom               | Fixed daily reminder           | Not specified                       | 5 min-2 h                          |
| One-tap meeting pause                           | Yes (30m/60m/rest of day) | Not mentioned                        | Not mentioned           | Not mentioned                  | Not mentioned                  | Not mentioned                       | Pause exists, not meeting-specific |
| Lunch mute                                      | Yes                       | Not mentioned                        | Not mentioned           | Not mentioned                  | Not mentioned                  | Yes (skips lunch)                   | Not mentioned                      |

## Comparison on privacy, price, size

| Dimension               | DeskBreak                                              | DeskStretch                 | Stiff                | Moova                               | Stretch Reminder & Desk Breaks    | deskmo                               | Stand Up!          |
| ----------------------- | ------------------------------------------------------ | --------------------------- | -------------------- | ----------------------------------- | --------------------------------- | ------------------------------------ | ------------------ |
| Price to use everything | $0                                                     | $0                          | $29.99+ for Pro      | Plus tiers $6.99+                   | $2.99/mo+                         | $5.99/mo+                            | $0 (optional tips) |
| Ads                     | None                                                   | Yes                         | None claimed         | Not stated                          | Yes                               | Not mentioned                        | Not mentioned      |
| Account                 | None                                                   | None                        | Email sign-up exists | Not stated, identity data collected | None                              | Sign-in options                      | Not mentioned      |
| Privacy label (iOS)     | Not linked: usage data, device ID; no tracking (to be set in App Store Connect) | Data Not Collected          | 8 data types linked  | 10+ linked, some tracking           | Tracking and linked usage/ad data | Many linked incl. health and fitness | Data Not Collected |
| iOS size                | ~12 MB (brief, unverified)                             | 25.3 MB                     | 88.2 MB              | 369.4 MB                            | 99.5 MB                           | 131.1 MB                             | 21.8 MB            |
| Languages               | English                                                | English (Japanese per text) | 7                    | English                             | 33                                | English                              | English            |

## Where DeskBreak is better

- It is the only app in this set that combines a free install with no ads, no account, no IAP and an all-free guided break. DeskStretch and Stand Up! are also free with Data Not Collected, but DeskStretch shows ads and Stand Up! has no guided exercises.
- Smallest iOS download of those with a stated size (12 MB, unverified, versus 21.4 to 369.4 MB). This needs a measurement on the signed build.
- One-tap meeting pause (30m, 60m, rest of day) and lunch mute: none of the seven listings mention a meeting pause. This is the clearest functional difference, but it rests on absence from listing text, not testing.
- Break length chosen up front (30 s / 1 min / 3 min): not mentioned by any competitor listing.
- Privacy and cost gap against the apps people actually install: Moova collects linked identity, purchase and health data and charges up to $59.99 on iOS; Stiff collects health and contact data; deskmo needs a subscription.
- No streaks or scores (Stretch Reminder & Desk Breaks, Stiff and others lean on streaks and levels). Whether that is a benefit for the target user is untested.

## Where DeskBreak is behind

- Content depth: 6 moves in total against 26 free (Stiff), 25 free of 48 (StretchPause) and 3 routines per area (Stretch Reminder & Desk Breaks). Repeat use will feel repetitive sooner.
- English-only UI against 33 languages (Stretch Reminder & Desk Breaks) and 7 (Stiff). Also conflicts with the AGENTS.md localization expectations for games; not strictly applicable to utilities, but a market gap.
- No Apple Watch or Wear OS (Moova and Deskly have Watch apps on iOS).
- Stiff and DeskStretch match it on work hours and the 30-120 interval, so those are not differences.
- No ratings, reviews, install base or update history; Moova has 1.8K iOS ratings and 50K+ Play installs, Stand Up! has 4.5K ratings.
- No step-aware or calendar-aware reminders (deskmo and Moova mention step data).
- DeskBreak has no stand-up or walking breaks, only seated moves.
- Unverified: DeskBreak's own cold-launch time, frame rate and memory (DESIGN.md says "unmeasured on devices"), so no performance advantage can be claimed.

## Conclusion

The evidence supports a narrow claim, not a general one. For a user who wants a free, offline, no-account, no-ad seated break with the ability to silence reminders for a meeting in one tap, DeskBreak looks better than every app checked on these four dimensions: total cost, tracking, account and ad burden, download size (once measured), and meeting/lunch interruption control. Evidence strength is moderate: it rests on store listings, not on use of the competitors.

The evidence does not support "better than similar apps" on the core task overall. On content (6 moves versus up to 26 free), localization, Watch support and social proof, DeskBreak is behind. The comparison says nothing about guidance quality, usability or design, which the AGENTS.md market-superiority gate also requires, and DeskBreak's performance budgets are unmeasured. Before treating the superiority gate as met:

1. Run a timed task comparison (taps and seconds from notification to first cue, and silencing reminders for a meeting) against DeskStretch, Stiff and Moova on the same device. Record it.
2. Install the competitors to confirm the "not mentioned" meeting-pause and free-tier findings.
3. Measure DeskBreak size, cold launch and frame rate on signed builds.
4. Decide whether six moves is enough, or add more; reconsider the English-only UI.
5. Re-fetch the competitor pages at release time; several are newly released and change often.

## Not verified

- Exact years of "Jul 19", "Nov 24", "Dec 9", "Nov 15", "Aug 19" iOS update dates (not shown); the year is likely 2026 but I did not confirm.
- Google Play download sizes and languages (not on the web page).
- Whether Moova, deskmo and Stiff require an account.
- Which Moova and deskmo guided breaks are free.
- Exact Moova Play IAP tiers.
- Real-device behavior of any competitor's reminders.

## Review mining (2026-12-19)

Samples are small and dated where the source allowed. Sources were [JustUseApp](https://justuseapp.com/) aggregations and App Store pages; Google Play pages could not be fetched this time. Treat the counts as signals, not frequencies.

| App                                                                                               | Sample                   | Repeated complaints                                                                                                          | Repeated praise                                          |
| ------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Moova ([id1518522560](https://apps.apple.com/us/app/id1518522560))                                | 21 reviews               | "Free" but paywalled (3); about 10 stretches repeat (1); login wall (1); a randomization bug and short history (2024 review) | Guided short breaks and schedules (about 14)             |
| Wakeout ([id1242116567](https://apps.apple.com/us/app/wakeout-1-min-moves-anywhere/id1242116567)) | about 20 of 33           | Trial and lifetime billing (7+); reminders that need turning on daily and a 4-a-day cap (5+); loud sound (2)                 | Videos and timer                                         |
| Bend ([id1513988468](https://apps.apple.com/us/app/-/id1513988468))                               | App Store page and press | All-or-nothing streak, repetitive content, pausing resets the transition timer, no dark mode                                 | Illustrations instead of videos, beeping transition cues |
| Stand Up! ([id828244687](https://apps.apple.com/us/app/stand-up-work-break-timer/id828244687))    | 1 review (2017)          | Quiet one-shot alarm, paid sounds                                                                                            | n/a                                                      |

**What the 2026-12-19 build changes in response.**

- 12 code-drawn animated moves, two per area, replace the six static pictures. A favorite area alternates its two moves between breaks.
- A live beat cue sits beside a countdown ring. Pause and resume continue the same pose and time.
- Optional haptic beats (a new move, a switch of side, a finished break).
- "Days with a break" sits on the 7-day chart. There is still no streak to lose.
- Still poses replace motion under Reduce Motion.
- Unchanged: no paywall, ads, account or tracking.

**Still behind.**

- Exercise count: 12 moves against 26 free (Stiff) and 25 free of 48 (StretchPause).
- An English-only interface.
- No Watch app.
- No ratings yet.
- On-device cold launch and frame timing are not yet measured on physical hardware.
