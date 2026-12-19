# Tini apps: store title review (US, 2026-12-19)

Title review under AGENTS.md "Long-tail publishing and offline ASO" for the eight live apps that ranked outside the top 25 for their site page's primary query in the [search baseline](2026-12-19-tini-apps-search-baseline.md). Scope: the en-US App Store listing in each app's `store.config.js`. Other locales are unchanged.

## Method

App Store search matches words across the title, subtitle and keyword field, so a word only has to appear once across the three. For each app, the review checked:

- whether every word of the primary query is in one of those fields
- which keyword entries repeat a title or subtitle word, which wastes keyword characters
- whether a natural challenger title fits in 30 characters and improves clarity

AGENTS.md says to "use the title only when it improves clarity", so titles change only where both conditions hold.

## Finding

Seven of the eight listings already carry every query word across the three fields. The exception is IEPBinder, which lacks "tracker". "App" in FlareCheck's query is generic and was not counted. Missing words therefore do not explain most of the misses. The likelier causes are the apps' age (released 2026-12-05 to 2026-12-18) and their lack of ratings. The [review request](../../packages/review-request/src/core.ts) added in the same change addresses ratings. The baseline's name-wording hypothesis is corrected accordingly.

## Per app

| App        | Query                            | Current title / subtitle                                      | Challenger title                                                             | Decision                                                                                                                                                                                                                                                                                                                   |
| ---------- | -------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HullLedger | boat maintenance log             | Boat Maintenance: HullLedger / Marine service & safety log    | "Boat Maintenance Log: HullLedger" is 32 characters, over the limit          | Keep. "Log" is in the subtitle.                                                                                                                                                                                                                                                                                            |
| RigAtlas   | RV maintenance log               | RV Maintenance: RigAtlas / Motorhome service & checklists     | **RV Maintenance Log: RigAtlas** (28)                                        | **Changed.** It names what the app is (a record, not a service finder). Two 0-rating "RV Maintenance Log" apps rank for the query while RigAtlas does not. "Log" moves out of the keywords, and "schedule" replaces it. "RV maintenance schedule" was the original research phrase in `docs/ideas/SUBSCRIPTION-COHORT.md`. |
| Leafcue    | plant watering reminder          | Leafcue: Plant Watering / Watering reminder, offline          | "Plant Watering Reminder: Leafcue" is 32 characters, over the limit          | Keep. Keyword "reminder" repeated the subtitle and is replaced by "orchid", a common houseplant search term. Untested.                                                                                                                                                                                                     |
| ScaleRota  | reptile feeding tracker          | Reptile Tracker: ScaleRota / Feeding, sheds & weight log      | "Reptile Feeding: ScaleRota" drops "tracker" and narrows the app             | Keep                                                                                                                                                                                                                                                                                                                       |
| FlareCheck | fire inspection checklist app    | FlareCheck: Fire Inspection / Safety checklist & PDF report   | "Fire Inspection Checklist" would lose the brand                             | Keep                                                                                                                                                                                                                                                                                                                       |
| AmpBench   | voltage drop calculator          | AmpBench: Electric Calculator / Voltage drop, Ohm's law & AWG | "Voltage Drop Calculator" would hide the Ohm's law and AWG tools             | Keep                                                                                                                                                                                                                                                                                                                       |
| CertOak    | IT certification renewal tracker | IT Cert & CPE Tracker: CertOak / Renewal dates & learning log | None fits in 30 characters with the brand                                    | Keep. Keywords "renewal" and "cpe" repeated the title and subtitle and are replaced by "credential" and "expiration" (the US word; "expiry" stays). Third-party certification names are not used, because Apple does not allow trademarked terms in keywords.                                                              |
| IEPBinder  | IEP meeting tracker              | IEPBinder: School & Therapy / Meetings, incidents, claims     | "IEP Meeting Tracker" would lose the brand and the claims and incidents tabs | Keep. Keywords "school meeting" and "therapy" repeated title words and are replaced by "tracker", "meeting" and "binder".                                                                                                                                                                                                  |

## Offline

Each of these apps records the user's own data on the device, with no account. The query intent is the job, not "offline", so no title change adds "offline". Leafcue already says it in its subtitle.

## How to judge it

These edits ship with each app's next store version through `docs/RELEASE.md`, together with the review request. Only RigAtlas changes its title, so after release compare its rank change with the seven controls using `npm run market:scan`. The review request reaches every app at once, so the rank change from ratings shows up in the controls too. Keyword-only edits are small and are judged per app.
