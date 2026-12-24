# Skeinlot: product brief

Queue entry: rank 48, Q26-C03, "Yarn stash organizer". Written 2026-12-24 before any code.
Status: **demand not validated**. Built by the scheduled launch-factory task under the owner's request for one
new product per run; no field test was done first. "Skeinlot" is a working name, checked with one web search
(no product of that name found; not a trademark search).

## User and job

- **User:** a knitter or crocheter with a stash of roughly 20 to 300 yarns who plans projects from it.
- **Job:** before casting on or buying, see whether one dye lot of a yarn can cover the project, hold those
  skeins for it, and know exactly what is still missing.
- **Today's workaround:** Ravelry's stash pages, a spreadsheet, a photo of the labels, or digging through the bins.
- **Search phrase (hypothesis, en-US):** `yarn stash tracker`. Search volume: unknown.

## Competitors read on 2026-12-24

Store listings only (US App Store pages unless noted). None was installed or run, so every comparison below is a
hypothesis. Years are missing from several version dates on the pages.

| Product                        | Link                                                    | What its listing says                                                                                                       | Price                                       | Notes                                                                                                                                                    |
| ------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| StashTracker: Knit & Track     | https://apps.apple.com/us/app/stashtracker/id6748762823 | Dye lots, yarn linked to a pattern with amount used, yarn calculator, JSON and CSV export, offline, no account, iCloud sync | Free, lifetime unlock $5.99                 | Version 2.5, 2 ratings (5.0). No reserved or free amount and no shortage described.                                                                      |
| Tricodex: Knitting Row Counter | https://apps.apple.com/app/id6808173292                 | Dye lots tracked; what projects reserved is subtracted from what is available; skein calculator subtracts the stash         | Free with ads, subscription $1.99 and $8.99 | Version 1.4.2. Closest rival on reserving. Tracking and linked data in its privacy label; free tier limits. No dye-lot check on a reservation described. |
| Yarn Hoarder                   | https://apps.apple.com/us/app/yarn-hoarder/id6748589361 | Several dye lots per yarn, storage places, barcode scan, row counters                                                       | Free, Premium $9.99 a year                  | 19 ratings (4.6). Account-linked; CSV export is Premium.                                                                                                 |
| Yarn Stasher                   | https://apps.apple.com/us/app/id6754806168              | Dye lot, gauge, grouping by project or bin, duplicate warning, label scan credits                                           | Free, scan credits $0.99 to $19.99          | Version 1.14.0. Guest use works; account for backup.                                                                                                     |
| Yarnventory                    | https://apps.apple.com/us/app/yarnventory/id1524386017  | Dye lot field, yarn connected to projects, iCloud sync                                                                      | Free up to 20 yarns, $19.99                 | 5 ratings (2.6).                                                                                                                                         |
| Stash2Go                       | https://apps.apple.com/ca/app/stash2go/id668448945      | Ravelry stash and projects on the phone                                                                                     | CA$12.99                                    | 10 ratings (3.8). Ravelry is the strongest free alternative behind it.                                                                                   |

Google Play search "yarn stash" on 2026-12-24 listed, among others, Yarn Stash & Project Log, YarnStash, Yarny,
Stash2Go II and Stash & Stitch. Their listings were not read.

**Recurring complaint:** thin evidence. The only complaints found were one report of a stash lost after an update
(Yarnventory, 2024-05-26), barcode scans that miss some brands and confusion about a shared database (Yarn Hoarder,
2025). Sample: about ten written reviews across six listings. That dye lots get mixed by mistake is our assumption
from how knitters talk about lots, not something sampled from reviews.

## Our measurable advantage (hypothesis)

1. **One lot or not:** for each yarn a project needs, Skeinlot answers in one line whether a single dye lot covers
   it, and names that lot. No listing read describes a dye-lot check on a reservation. Measured by the planner's
   tests, not with knitters.
2. **An exact shortage:** when no lot covers it, it says how short the best lot is and gives both ways out
   ("2 more skeins of lot 4471, or all 6 from one new lot"), rounded up to whole skeins.
3. **Free is not the same as owned:** every yarn shows free, held and used amounts per lot, so the same skeins are
   never promised to two projects. Tricodex's listing describes this too; we match it without an account, ads or
   limits.
4. **Yours to keep:** no account, works with no signal, CSV export and a full backup with a tested restore, on
   Android as well.

Where we are weaker: no barcode or label scan, no Ravelry import, no pattern library, no row counter, no photos in
version 1, no sync between devices. Rivals are on the market with users; Skeinlot is not.

## Standalone or part of another app

Standalone. No Foundry app keeps a stock with reservations. The prototype at `apps/ideas/knitting-row-counter`
(rank 60) counts rows for the same audience; if both ever ship, the row counter belongs inside this app as a
project tool, not as a second listing. No other Foundry app serves knitters.

Entries passed over on the way to rank 48: rank 45 (keg deposits) is a mode of Crateback; rank 46 (freezer
inventory) has at least six freezer apps that already work offline without an account and we found no measurable
advantage; rank 47 (kitchen equipment downtime) would be another food-trade log beside ColdHold; ranks 43 and 44
have a project.

## Baseline, target and stop condition

- **Task:** "Can I make this 6-skein cardigan from my stash in one lot?" with a 40-yarn stash.
- **Baseline:** unknown; no rival was run. On paper or Ravelry it means opening each stash entry.
- **Target:** answer visible within 3 touches from the project, and correct in every planner test case.
- **Stop:** if five knitters shown the app see no use for the lot check over what they use today, park it and
  keep the planner as a possible feature for a row-counter app.

## Not covered by this brief

Search volume, review mining at scale, installed-rival comparison, user observation, pricing. All unknown.
