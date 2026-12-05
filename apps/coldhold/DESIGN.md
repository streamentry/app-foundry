# ColdHold — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Owners, managers and shift leads of small restaurants, cafés and food trucks who
must record fridge, freezer and hot-holding temperatures several times a day and show the log to an inspector. Staff
change often, so the app needs zero-learning entry, very large targets and clear out-of-range prompts.

**One job the first screen must accomplish:** Show today's board: which units are due a check now, and record a
temperature in two taps.

**Current alternative, point of improvement, and competitor screenshots:** Clipboard sheets on the walk-in door, or
sensor subscriptions with hardware. ColdHold makes the clipboard faster and more honest. Out-of-range readings
require a corrective action and a recheck, and the log exports cleanly. Competitor captures: TODO (human).

**Design thesis and enduring principles:** *A thermometer on every row.* Each unit shows its allowed band as a
horizontal scale with the last reading marked on it, so "in range" is visible spatially and in words. What should
endure is user-set limits, a corrective action that cannot be skipped, and initials on every entry.

**Distinct content hierarchy / primary action flow:**
1. Today board: units grouped as Cold (fridges, freezers, walk-ins, prep rails) and Hot (hot holding), each with its
   band, last reading and time, and status (DUE NOW / OK / OUT OF RANGE). Tapping a unit opens a big keypad sheet.
2. Record (sheet): a large keypad with a value in tenths and a ± key, initials (remembered per device), and save.
   If the value is out of the unit's band: "Out of range — what did you do?" Choose a corrective action from an
   editable list (starter: adjusted thermostat, moved food to another unit, discarded food, reheated, called for
   service, other) plus a note. Then offer "Recheck in 30 min" (schedules a local reminder if permitted) and link the
   later reading as the recheck.
3. Daily checklist: opening and closing tasks (user-defined), each ticked with initials and time, resetting daily
   by local date.
4. Log: by day, with every reading and action. Export CSV and share a text summary for a date range.
5. Units: name, kind (cold/hot), min and max in tenths in the display unit, check interval in hours. Starter units
   have **no limits** until set. Suggestion chips such as "41°F / 5°C max for cold holding" are labelled "common
   reference — confirm with your local food code".
Storage: temperatures are integer tenths of °C internally, converted for °F display with explicit rounding. Due =
last reading time + interval, and the board recomputes on app focus.

**Typography / type scales / number treatment:** Very large keypad digits (34pt) and a 56pt value display, both
tabular. System sans.

**Semantic light + dark palettes:** Ice and ember.
- Light: canvas `#EEF3F8`, panel `#FFFFFF`, well `#DEE7F0`, ink `#101B26`, muted `#475665`, rule `#C2CEDA`,
  cold `#0F5B8F`, hot `#A33A12`, ok `#1E6B3A`, out `#AE2328`, due `#8A4B00`, accent `#0F5B8F`, onAccent `#FFFFFF`.
- Dark: canvas `#0A1119`, panel `#121C27`, well `#1A2634`, ink `#E8EFF6`, muted `#A6B4C2`, rule `#2B3A4B`,
  cold `#82BCEB`, hot `#FFA27E`, ok `#7FD19A`, out `#FF9C9C`, due `#FFBA73`, accent `#82BCEB`, onAccent `#061424`.

**Shape / spacing / density:** Full-width unit rows, 72pt tall, with an embedded 8pt band scale. Keypad keys are 72pt
squares with 12pt corners.

**Art direction, image roles, and sources:** None. The icon is an original thermometer bulb split blue/ember (SVG
in-repo).

**Motion and reduced-motion equivalent:** After saving, the reading marker moves to its position on the band in
200ms. With reduced motion it appears in place.

**First run, empty, loading, success, offline, error and recovery states:** First run is "Add your first fridge" with
limits required before the first reading. A unit without limits cannot record and prompts the user to set them. Due
units sort first.

**Platform differences and native components:** iOS form sheet with detents, an Android bottom-sheet-styled modal,
local notifications for rechecks and the share sheet.

**Localization / RTL / dynamic-type checks:** The keypad keeps its order in RTL (digits are LTR). Large text keeps the
keypad on screen by shrinking the spacing first.

**Usability targets:** A new staff member records a reading in under 10 seconds unaided. An out-of-range reading
always has an action.

**Three design anti-patterns / explicit do-not-copy list:** (1) No "health code compliant" or HACCP certification
claims. (2) No skipping corrective actions. (3) No sensor/IoT promises.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 12 units with 2 years of
readings at 3 per day (about 26,000 readings). Flow: open the app, record a reading, save.

```json
{
  "ios": { "coldStartP90Ms": 1400, "feedbackP95Ms": 80, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2000, "feedbackP95Ms": 120, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 45 }
}
```
