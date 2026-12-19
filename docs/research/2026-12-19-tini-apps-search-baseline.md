# Tini Apps search baseline (2026-12-19)

Where each app stands in search on the day the runlumi.app/apps rebuild went live (streamentry/app-foundry#142), so later changes can be measured against it. The full per-app tables are in [the competitor scan](2026-12-19-tini-apps-competitor-scan.md) (`npm run market:scan`, data in the `.json` beside it).

## What was measured

- **App Store search, US.** One search per app with the primary query its site page targets (`site/src/content/apps/<id>.json`), through the public iTunes Search API. Its order approximates the App Store app's search order but is not identical.
- **Web search.** A web search on 2026-12-19 returned no runlumi.app/apps page, even for exact app names. The rebuilt site's 116 URLs were submitted to IndexNow the same day (HTTP 202). Google Search Console and Bing Webmaster Tools are not set up, so there is no impression or click data.
- **Not measured.** No app or competitor was installed or timed, so nothing here shows that an app does the core task better. The AGENTS.md market-superiority gate still needs that evidence per app. DeskBreak's [market comparison](../../apps/deskbreak/docs/market-comparison.md) is the model for it.

## Results

| Status                         | Apps                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Ranked first for its own query | Acrefolio ("septic and well log"), BeadMark ("weld inspection log")                                    |
| In the top ten                 | ColdHold #6 ("food temperature log"), StillBell #8 ("meditation timer")                                |
| Live, not in the top 25        | AmpBench, CertOak, FlareCheck, Flipdeck, Gridwell, HullLedger, IEPBinder, Leafcue, RigAtlas, ScaleRota |
| Not live yet                   | the other 20 apps on the site                                                                          |

- All 14 live apps have **0 ratings**. They first went on sale between 2026-12-05 and 2026-12-18.
- Nine of the ten unranked apps are found at #1 when searched by their own store name, so the listings are indexed. IEPBinder (released 2026-12-18) was not yet found by name.
- **Query in the store name, still outside the top 25:** Gridwell ("Sudoku Offline: Gridwell") and Flipdeck ("Offline Flashcards: Flipdeck"). Their other results include apps with hundreds of thousands to millions of ratings (Sudoku.com 1.9M, Quizlet 1.15M). StillBell (#8 for "meditation timer") is in the same position against Insight Timer (450K). For these, the head query is a long-term target and more specific queries are the realistic first goal.
- **Part of the query missing from the store name, while apps with 0 ratings that carry the full phrase appear:** HullLedger ("Boat Maintenance: HullLedger"; four of its five other results are "... Boat Maintenance Log" apps with 0 ratings), RigAtlas ("RV Maintenance: RigAtlas"; two "RV Maintenance Log" apps with 0 ratings) and Leafcue ("Leafcue: Plant Watering"; "Plant Nudge Water Reminder" with 0 ratings). Ratings alone do not explain these misses; the missing word ("log", "reminder") looks like a factor. Later check (same day, [title review](2026-12-19-tini-apps-title-review.md)): the missing words are in each listing's subtitle or keyword field, which App Store search also matches, so the name is at most a weak factor. The API order is not the store app's order.
- **Part of the query missing, pattern unclear:** ScaleRota ("Reptile Tracker: ScaleRota" for "reptile feeding tracker"; the 0-rating "Reptia – Reptile Tracker" appears without "feeding" either) and FlareCheck ("FlareCheck: Fire Inspection" for "fire inspection checklist app"; its other results have 3 to 1,340 ratings).
- **Different wording from the query:** AmpBench ("AmpBench: Electric Calculator" for "voltage drop calculator"), CertOak ("IT Cert & CPE Tracker: CertOak" for "IT certification renewal tracker"; small apps with 0 to 2 ratings appear, though neither carries the query) and IEPBinder ("IEPBinder: School & Therapy" for "IEP meeting tracker").
- The "top other result" column is what the search returns, not a judged competitor: it is off-topic for RigAtlas (Recreation.gov), IEPBinder (Zoom) and SoloLedger (Fiverr).
- Store names are from the iTunes lookup API on the same day and are recorded in the scan's JSON (`ownName`).

## Gaps this points to

1. **No live app asks for a rating,** although AGENTS.md ("Required review feature for returning users") requires a native review request in every eligible store build. Only DeskBreak (in review) has one. Addressed in source by `packages/review-request` and its wiring in the 14 apps; it reaches users with each app's next store version.
2. **Eight live store names do not carry their page's full primary query:** HullLedger, RigAtlas, Leafcue, ScaleRota, FlareCheck, AmpBench, CertOak and IEPBinder. The [title review](2026-12-19-tini-apps-title-review.md) found that all query words except IEPBinder's "tracker" were already in the subtitle or keywords. It changes RigAtlas's title and fixes repeated keywords for CertOak, IEPBinder and Leafcue. The changes ship with each app's next store version through the normal release process.
3. **No measurement of web search.** Without Search Console and Bing Webmaster data, the site's effect cannot be seen. Both need the owner's accounts.
4. **No task-level comparison** for any app except DeskBreak.

## Rerun

Run `npm run market:scan` monthly and after each store-metadata change, and compare the rank column with this baseline. Keep each dated output; do not overwrite this one.
