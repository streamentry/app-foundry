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
- **Query not fully in the store name, while small apps that carry it do appear:** HullLedger ("Boat Maintenance: HullLedger"; four of its five other results are named "... Boat Maintenance Log" and have 0 to 3 ratings), RigAtlas ("RV Maintenance: RigAtlas"; two "RV Maintenance Log" apps with 0 ratings appear), Leafcue ("Leafcue: Plant Watering"; a "Water Reminder" app with 0 ratings appears) and CertOak ("IT Cert & CPE Tracker: CertOak"; apps with 0 to 2 ratings appear). Ratings alone do not explain these misses; the wording of the name looks like a factor. This is a hypothesis: subtitles and keyword fields were not checked, and the API order is not the store app's order.
- **Query wording differs from the name:** AmpBench ("Electric Calculator" vs "voltage drop calculator") and IEPBinder ("School & Therapy" vs "IEP meeting tracker").
- **Unclear:** ScaleRota ("Reptile Tracker: ScaleRota") and FlareCheck, whose other results are small apps (0 to 1,340 ratings).
- The "top other result" column is what the search returns, not a judged competitor: it is off-topic for RigAtlas (Recreation.gov), IEPBinder (Zoom) and SoloLedger (Fiverr).

## Gaps this points to

1. **No live app asks for a rating,** although AGENTS.md ("Required review feature for returning users") requires a native review request in every eligible store build. Only DeskBreak (in review) has one.
2. **Six live store names do not carry their page's primary query:** HullLedger, RigAtlas, Leafcue, CertOak, AmpBench and IEPBinder. A title review under AGENTS.md "Long-tail publishing and offline ASO" would record the current name, a natural challenger and where the term belongs (name, subtitle or keywords). A name change ships as a store update through the normal release process.
3. **No measurement of web search.** Without Search Console and Bing Webmaster data, the site's effect cannot be seen. Both need the owner's accounts.
4. **No task-level comparison** for any app except DeskBreak.

## Rerun

Run `npm run market:scan` monthly and after each store-metadata change, and compare the rank column with this baseline. Keep each dated output; do not overwrite this one.
