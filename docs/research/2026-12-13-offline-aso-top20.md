# Offline-first ASO shortlist: top 20 apps for ≥1,000 MAU each (2026-12-13)

Goal: choose 20 offline-first apps that could each reach **more than 1,000 monthly active users** from App Store
search alone, with no paid acquisition. They launch free (see "Monetization" in `AGENTS.md`).

**Status: hypothesis.** This scan measures **competition and proven category demand**. It does not measure search
volume. Confirm each primary keyword's popularity before building (see "Validation still owed").

## Method

1. **Appfigures Keyword Inspector (US, iPhone).** The trial account allows only a few keyword lookups per day, and
   the limit was used up after one: `incremental idle game` = **popularity 5** (very low). That means the trial
   cannot score the shortlist in one day.
2. **iTunes Search API (US, top 10 results per keyword, 57 keywords).** For each keyword we recorded:
   - **Demand proxy:** the total rating count of the top 10 apps (log10). Many ratings mean people search for and
     install apps in this category.
   - **Beatability:** how many top-10 slots go to apps with fewer than 2,000 ratings, apps not updated in over a
     year, and apps rated below 4.4. We subtract the median rating count of the top 10.
   - Score = demand + 0.35×weak + 0.15×stale + 0.15×low-rated − 0.35×log10(median). The raw data is in
     [2026-12-13-offline-aso-keyword-scan.csv](2026-12-13-offline-aso-keyword-scan.csv).
3. **Judgment filters.** We dropped keywords with too little demand for 1,000 MAU (`bpm tap tempo`,
   `darts scorer`). We dropped categories where giants hold every slot (`document scanner`, `solitaire`,
   `offline games`, `habit tracker`, `to do list`, `period tracker`, `budget tracker`). We dropped health and
   medical categories (`contraction timer`, `medication reminder`, `intermittent fasting`) because of the claim
   rules. Some apps overlap the existing catalog; those are marked **Promote** instead of being new builds.

Reading 1,000 MAU: a free utility with about 25% month-1 retention needs roughly 3,000 to 4,000 new installs a
month to hold 1,000 MAU. In practice that takes a top-3 rank for a primary keyword with popularity of about 30 or
more, plus long-tail keywords and widgets or a daily habit loop.

## Top 20

| #   | App (working concept)                                                | Primary / secondary keywords               | Why it can win                                                                                                                | Score       | Catalog                                |
| --- | -------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------- |
| 1   | **Offline Sudoku** with a daily puzzle and no ads                    | sudoku offline, sudoku no wifi             | Very high demand. The #2 result has only 49 ratings, and 4 of the top 10 are weak                                             | 6.65        | New (game)                             |
| 2   | **Plant watering reminder** with per-plant schedules and widgets     | plant watering reminder, plant care        | 7 of the top 10 are weak; the median app has 92 ratings                                                                       | 7.83        | New                                    |
| 3   | **Offline flashcards** with spaced repetition and CSV/Anki import    | flashcards, flashcard maker                | Huge demand. Apart from Quizlet the field is thin; the median app has about 1.4k ratings                                      | 7.03        | New                                    |
| 4   | **Meditation timer** with bells, intervals and Health minutes        | meditation timer, zazen timer              | Insight Timer aside, 6 of the top 10 are weak                                                                                 | 6.99        | New                                    |
| 5   | **Offline expense tracker** with no account and CSV export           | expense tracker offline, money manager     | Explicit "offline" search intent; 7 weak slots                                                                                | 6.58        | New                                    |
| 6   | **Unit converter** that is fast, offline and works from a widget     | unit converter, convert units              | 5 weak slots; old-looking incumbents                                                                                          | 6.55        | New                                    |
| 7   | **Tip and bill split** in one screen                                 | tip calculator, bill splitter, split check | Two keywords in one app; 5 of the top 10 rated below 4.4                                                                      | 6.27 / 7.01 | Promote with Trip Cost Split Notebook  |
| 8   | **Ruler and AR tape measure**                                        | ruler, tape measure, measure               | 6 of the top 10 rated below 4.4, so poor quality is the opening                                                               | 7.29        | New                                    |
| 9   | **Subscription tracker** with renewal alerts and no bank login       | subscription tracker, cancel subscriptions | Median app has 261 ratings; the no-bank-access angle sets it apart                                                            | 7.80        | Promote Subscription Renewal Notebook  |
| 10  | **Tally counter** with multiple counters, a widget and Watch support | tally counter, counter, click counter      | 6 stale apps in the `counter` results                                                                                         | 6.02 / 6.54 | New (keep separate from Knitting Rows) |
| 11  | **Dice roller** for RPG notation (2d6+3) and board games             | dice roller, dnd dice                      | 6 weak and 3 low-rated apps                                                                                                   | 6.79        | New                                    |
| 12  | **Sound / decibel meter** with an honest "not calibrated" label      | decibel meter, sound meter, noise meter    | 4 stale incumbents                                                                                                            | 6.32        | New                                    |
| 13  | **Loan calculator** with amortization table and extra payments       | loan calculator, mortgage calculator       | 6 weak slots. Needs a "no financial advice" note                                                                              | 6.38        | New                                    |
| 14  | **Countdown "days until"** with Lock Screen widgets                  | days until, countdown, event countdown     | High demand; 4 weak slots; widgets keep users coming back                                                                     | 6.10        | New                                    |
| 15  | **Chess and board-game clock**                                       | chess clock, game timer                    | The dedicated clock apps have 3 to 343 ratings, so the slot is open. Demand is uncertain because chess.com inflates the total | 9.52*       | New                                    |
| 16  | **Score keeper** for card and board games                            | score keeper, scoreboard                   | 5 weak and 4 stale apps                                                                                                       | 6.12        | Promote Board Game Score Sheets        |
| 17  | **Minesweeper** with an original look and no-guess boards            | minesweeper, minesweeper offline           | 4 weak and 3 stale apps                                                                                                       | 5.90        | New (game)                             |
| 18  | **Golf scorecard** that works offline and has no GPS paywall         | golf scorecard, golf score                 | The #1 result has 27 ratings                                                                                                  | 5.81        | New                                    |
| 19  | **Gym workout log** that is offline with fast set entry              | gym workout log, workout tracker           | The #1 result has 12 ratings, though Strong and Hevy sit below it                                                             | 5.85        | New                                    |
| 20  | **Birthday reminder** that imports from Contacts, with widgets       | birthday reminder, birthday countdown      | 4 weak slots; one rated listing is paid                                                                                       | 5.89        | New                                    |

*The chess clock score is inflated by Chess.com's 962k ratings. Confirm its popularity before it moves up.

**Bench (next in line):** nonogram (5.53), idle game offline (5.71, but Appfigures `incremental idle game` = 5),
car mileage log (6.92; overlaps Road Trip Fuel Ledger and must avoid tax claims), bubble level, wheel spinner.

## Shared build notes

- Build one lean template: local SQLite or MMKV storage, widgets, CSV export, `@foundry/icons` and haptics. Most
  of these apps need 1 to 3 screens, which keeps the 20 feasible. Each still needs its own `DESIGN.md` and
  distinct identity under the design contract.
- ASO: put the primary keyword in the title and the secondary keyword in the subtitle. Use the 100-character
  keyword field for long-tail terms. Name the app "Offline" or "No Wi-Fi" only where search intent shows it
  (sudoku, expense tracker).
- Widgets and a daily loop (rows 1, 2, 4, 9, 14, 20) are what turn installs into MAU. Rank those first.

## Validation still owed (do before building)

1. Check Appfigures popularity for each of the 20 primary keywords over the next few days, within the trial's
   daily limit. The target is popularity ≥ 30 and a beatable top 5. Drop anything below 15.
2. Check Google Play results for the same keywords. Utility competition there differs a lot.
3. Re-run the scan in 30 days to catch new entrants. The script is easy to repeat (iTunes Search API, top 10).
