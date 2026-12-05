# DryTrace — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Water-damage restoration technicians who return to a loss site daily, take
moisture meter readings at the same marked points, and must show drying progress to an adjuster. They work in damp,
dim rooms, so they need large numeric entry and a clear per-point status.

**One job the first screen must accomplish:** Show active jobs and which ones still have points above their dry goal
today. Primary action: take today's readings on a job.

**Current alternative, point of improvement, and competitor screenshots:** Paper moisture maps and spreadsheets, or
enterprise restoration platforms. DryTrace keeps a point-by-point daily reading grid, shows each point's trend
against its goal, counts equipment days, and exports a drying log. Competitor captures: TODO (human).

**Design thesis and enduring principles:** *The drying curve is the story.* Every moisture point shows a small
sparkline of its readings, falling toward a dashed goal line. A job reads as a grid of rooms, each with its points'
status words. What should endure is that the same points are re-read daily, the goal comes from the user's own dry
reference, and readings are never edited silently. Edits are timestamped.

**Distinct content hierarchy / primary action flow:**
1. Home: active jobs with "4 of 11 points at goal" and the days since the loss, then a Closed section.
2. Job: header with address, loss date, user-entered category and class labels (free choice from editable lists,
   no compliance claims), and the drying day number. Then rooms, each with its points as rows showing the material,
   location, latest reading, goal, a sparkline and status (AT GOAL / DRYING / NOT READ TODAY). Then Equipment.
3. Daily readings (modal): steps through every point in order with a big numeric field, the previous value shown and
   "next point" on return. On save it creates readings dated today.
4. Point: reading history table and the goal (a dry-standard reading taken from an unaffected reference of the same
   material). Edit goal.
5. Equipment: placed units (kind: dehumidifier, air mover, air scrubber, heater, other; ID; room; placed date; removed
   date). Equipment days are counted inclusively: removed − placed + 1, or today − placed + 1 if the unit is still on
   site.
6. Close job, when all points are at goal or the user confirms early closure. Then export the drying log PDF and CSV.
Readings are stored as integer tenths in the meter's own units/mode (the user selects a mode label per point:
%MC, REL, or other), and modes are never compared across points.

Reminders: an optional daily local reminder at a chosen time for active jobs.

**Typography / type scales / number treatment:** Rounded system font (`SF Pro Rounded` on iOS via
`fontFamily: 'System'` + rounded design where available; Android default) for headings, and tabular digits. The
reading entry is 56pt.

**Semantic light + dark palettes:** Teal water and dry sand.
- Light: canvas `#EDF4F3`, panel `#FFFFFF`, well `#DDEAE8`, ink `#0F2224`, muted `#465B5D`, rule `#BFD3D1`,
  accent `#0B6E6E`, wet `#0B5C8A`, dry `#1E6B3A`, stale `#8A4B00`, onAccent `#FFFFFF`, danger `#A8231F` (errors and destructive actions).
- Dark: canvas `#0A1415`, panel `#122021`, well `#1A2B2D`, ink `#E6F2F1`, muted `#A6BDBC`, rule `#2B4042`,
  accent `#6FD3CF`, wet `#86C3EE`, dry `#82D6A0`, stale `#FFBA73`, onAccent `#032222`, danger `#FF8F86`.

**Shape / spacing / density:** Room cards with 14pt corners. Points are dense rows (48pt) with a 64×20 sparkline.

**Art direction, image roles, and sources:** The sparklines are built from views, as bars or dots, with no SVG
dependency. The icon is an original droplet over descending steps (SVG in-repo).

**Motion and reduced-motion equivalent:** In daily entry the next point slides in at 180ms. With reduced motion it
is an instant swap.

**First run, empty, loading, success, offline, error and recovery states:** The empty state is "Start a job". A room
without points prompts "Add a moisture point". Daily entry lets the user skip a point, which stays "NOT READ TODAY".
A save failure keeps the entered values in the form.

**Platform differences and native components:** Native stack, modal sheets, the OS date picker, the share sheet and
local notifications (permission requested only when the reminder is turned on).

**Localization / RTL / dynamic-type checks:** Point rows reflow so the sparkline sits under the text at large sizes.

**Usability targets:** A tech records daily readings for 15 points in under 2 minutes. An adjuster understands the
PDF without explanation.

**Three design anti-patterns / explicit do-not-copy list:** (1) No IICRC / S500 compliance claims. (2) No colour-only
wet/dry status. (3) No mixing of meter modes in one chart.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 50 jobs; the largest has 40
points and 10 days of readings. Flow: open the app, open a job, enter daily readings, save.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
