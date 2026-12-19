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
- Several unranked apps already carry the query in their store name (Gridwell is "Sudoku Offline: Gridwell", Flipdeck is "Offline Flashcards: Flipdeck", HullLedger is "Boat Maintenance: HullLedger"). For those, the missing signals are ratings, downloads and listing age, not keywords.
- Where the leaders are weak (the top result from another seller has under 100 ratings), a few ratings could decide the query: CertOak (leader 41 ratings), FlareCheck (3), HullLedger (0), Leafcue (92), ScaleRota (99), and the top-ten ColdHold (1).
- Where the leaders are very large (Gridwell against apps with 1.9M ratings, Flipdeck 18K, StillBell 450K, RigAtlas 398K), the primary query is a long-term target; longer, more specific queries are the realistic first goal.
- Store names that do not carry the page's query: AmpBench ("Electric Calculator" vs "voltage drop calculator"), CertOak ("IT Cert & CPE Tracker" vs "IT certification renewal tracker"), IEPBinder ("School & Therapy" vs "IEP meeting tracker"). Subtitles and keyword fields were not checked here.

## Gaps this points to

1. **No live app asks for a rating.** Only DeskBreak (in review) calls the store review API. A well-timed request after a completed task, as DeskBreak does, is the largest available lever on store rank.
2. **No measurement of web search.** Without Search Console and Bing Webmaster data, the site's effect cannot be seen. Both need the owner's accounts.
3. **No task-level comparison** for any app except DeskBreak.

## Rerun

Run `npm run market:scan` monthly and after each store-metadata change, and compare the rank column with this baseline. Keep each dated output; do not overwrite this one.
