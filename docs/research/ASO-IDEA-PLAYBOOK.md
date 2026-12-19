# ASO and competitor playbook: finding app ideas that win search

Use this playbook to find offline-first app ideas that can earn installs from App Store search alone, with no paid
acquisition. It writes down the method behind
[2026-12-13-offline-aso-top20.md](2026-12-13-offline-aso-top20.md) so the next round can be repeated quickly.

Its output is a ranked shortlist of **hypotheses**. It measures competition and proven category demand. It does not
measure search volume or retention. Validate before building (step 5).

## 0. Set the target

Write down the goal before collecting keywords. Example: "1,000 MAU per app, US, iPhone, free, offline-first".

Rough math for a free utility: at about 25% month-1 retention, 1,000 MAU needs about 3,000 to 4,000 new installs a
month. From search alone, that usually takes a **top-3 rank** for a primary keyword with **Appfigures popularity of
about 30 or more**, plus long-tail terms.

## 1. Brainstorm seed keywords (40–80)

List the words people type, not product names. Write two or three words per seed in a `keywords.txt` file, one seed
per line (lines starting with `#` are comments). Good sources:

- Everyday jobs on a phone: timers, counters, converters, calculators, trackers, reminders, lists, scorekeeping,
  meters (sound, level, ruler), simple offline games (sudoku, minesweeper, nonogram).
- Intent words: "offline", "no wifi", "no account", "widget", "simple".
- Apple's Top Charts in Utilities, Productivity, Health & Fitness, Lifestyle and Games > Puzzle and Board.
- Autocomplete in the App Store search box on a real iPhone. Type the first word and note the suggestions.
- 1–3★ reviews of category leaders, for words like "ads", "subscription", "needs internet", "lost my data". Each
  complaint is a wedge.

Leave out ideas that break the Foundry rules before you score them: backends, medical, tax or legal claims, and
sensitive personal data (`AGENTS.md`). Leave out recreations of a specific existing game.

## 2. Run the competition scan

```bash
npm run aso:scan -- keywords.txt --country us --out docs/research/<date>-<topic>-keyword-scan.csv
```

For each keyword the script fetches the top 10 iPhone results from the public iTunes Search API (no account
needed) and records:

| Column                               | Meaning                                   | Why it matters                                                 |
| ------------------------------------ | ----------------------------------------- | -------------------------------------------------------------- |
| `sum_ratings_top10` / `demand_log10` | Total ratings of the top 10 apps          | Shows that people search for and install apps in this category |
| `median`                             | Median rating count of the top 10         | How strong a typical incumbent is. Lower is easier             |
| `weak_lt2k`                          | Top-10 apps with fewer than 2,000 ratings | Slots a new, well-made app can take                            |
| `stale_gt1y`                         | Top-10 apps not updated in a year         | Abandoned incumbents that lose rank over time                  |
| `lowq_lt4.4`                         | Top-10 apps rated below 4.4               | Users are unhappy, so quality alone is a wedge                 |
| `top4`                               | First four results `[ratings/stars]`      | Read these by eye; see step 3                                  |

`score = demand + 0.35×weak + 0.15×stale + 0.15×lowq − 0.35×log10(median)`

The weights favor open slots over raw demand. Treat differences under about 0.5 as noise.

Practical notes:

- The script uses `curl` because Node's `fetch` ignores the sandbox's HTTP proxy, and every lookup fails.
- Apple throttles at roughly 20 requests a minute. The script waits 1.5 s between lookups, so 60 keywords take
  about 2 minutes.
- Change `--country` (`gb`, `de`, `vn`…) to scan other storefronts. Competition varies a lot by country.

## 3. Read the results by eye (do not skip)

The score is a filter, not the decision. For each keyword in the top half:

1. **Check what inflates demand.** A single giant pushes the total up even when it doesn't serve the keyword
   itself. Example: Chess.com's 962k ratings inflated "chess clock", where the dedicated clock apps have 3 to 343
   ratings. Discount demand that comes from one app outside the category.
2. **Check for a weak app high in the list.** A 12–50-rating app at #1 or #2 is the strongest signal: Apple ranks
   it on its metadata, so a better app with the same keyword in its title can pass it.
3. **Check the minimum demand.** If the total is below about 50k ratings (`demand_log10` < 4.7), the keyword
   probably can't support 1,000 MAU on its own. Bundle it with a sibling keyword ("tip calculator" + "bill
   splitter") or drop it.
4. **Drop categories that giants own.** If the median is above about 50k and there are no weak slots
   (solitaire, document scanner, to-do list, habit tracker), drop the keyword.
5. **Open the top 3 listings.** Note paywalls, ads, forced accounts, online-only features and stale screenshots.
   Each one is a wedge you can name in the subtitle.

## 4. Choose the shortlist

Rank the survivors with these tie-breakers, in order:

1. **Fit with the Foundry rules.** Offline, no account, no claims we can't support.
2. **A reason to come back.** Widgets, reminders, a daily puzzle or a streak turn installs into MAU. A one-time
   tool (converter, ruler) needs much more search traffic for the same MAU.
3. **Overlap with the catalog.** Search `docs/ideas/ideas.json` and `subscription-cohort.json`. Where an idea
   exists, mark it **Promote**: rename or retarget the existing app instead of building a new one.
4. **Build size.** Prefer 1–3 screens that share the lean template (local storage, widgets, CSV export,
   `@foundry/icons`).

For each pick, record the app concept, its primary and secondary keywords, the evidence (score, weak slots, the
name of the weak app high in the list), and its catalog status. Use the table in the 2026-12-13 report as the
template.

## 5. Validate before building

1. **Appfigures popularity** (Keyword Inspector, US, iPhone). Check each primary keyword. Build if popularity is
   ≥ 30 and the top 5 is beatable. Drop anything below 15.
   - The trial allows only a few lookups a day, and the Related and Suggested reports count against the same
     limit. Check the 20 primary keywords over several days, starting with the highest-ranked.
   - Use a fresh tab: `https://appfigures.com/reports/keyword-inspector?keyword=<kw>&store=apple:ios`.
2. **Google Play.** Search the same keywords. Competition often differs a lot from iOS.
3. **App Store autocomplete.** If the keyword does not appear as a suggestion, its volume is probably small.
4. Save the validated numbers back into the shortlist doc. Re-run the scan after 30 days to catch new entrants.

## 6. Turn picks into store metadata

- **Title** (30 characters): the brand plus the primary keyword ("Tally — Tap Counter").
- **Subtitle** (30 characters): the secondary keyword plus your wedge ("Offline score keeper, no ads").
- **Keyword field** (100 characters): long-tail terms that aren't already in the title or subtitle. Separate
  them with commas, no spaces. Use singular forms and don't repeat words.
- Use "Offline" or "No Wi-Fi" in the name only where people search for it (sudoku, expense tracker).
- The first two screenshots must show the main task and the wedge. Follow `docs/RELEASE.md` for the rest.

## Output checklist

- [ ] `<date>-<topic>-keyword-scan.csv` saved in `docs/research/`
- [ ] `<date>-<topic>-topN.md` with method, table, bench list, exclusions and validation still owed
- [ ] Each pick has a primary and secondary keyword, evidence and a catalog status (new or promote)
- [ ] Unvalidated numbers are labelled as hypotheses
