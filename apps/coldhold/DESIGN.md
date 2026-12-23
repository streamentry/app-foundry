# ColdHold — product-specific design brief

Status: 1.1.0 brief, 2026-12-23 (first draft 2026-12-05). Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Owners, managers and shift leads of small restaurants, cafés and food trucks who
must record fridge, freezer and hot-holding temperatures several times a day and show the log to an inspector. Staff
change often, so the app needs zero-learning entry, very large targets and clear out-of-range prompts.

**One job the first screen must accomplish:** Say in one sentence what needs attention, and start the round that deals
with it.

**Current alternative, point of improvement, and competitor screenshots:** Clipboard sheets on the walk-in door, or
sensor subscriptions with hardware. ColdHold makes the clipboard faster and more honest. Out-of-range readings
require a corrective action and a recheck, and the log exports cleanly. Competitor captures: TODO (human).

**Design thesis and enduring principles:** *A thermometer on every row.* Each unit shows its allowed band as a
horizontal scale with the last reading marked on it, so "in range" is visible spatially and in words. What should
endure is user-set limits, a corrective action that cannot be skipped, and initials on every entry.

**Distinct content hierarchy / primary action flow:**
1. Today board: one headline (units out of range, checks due, or all in range) with a bar showing the split and one
   button, Start round. Under it three doors (Checklist, Log, Units), then a card per unit, Cold before Hot: name, last
   reading, band with the reading marked, status in words, limits or next check.
2. Round and record (sheet): one unit at a time with progress. A large keypad with tenths and a ± key, the band, the last
   reading, initials remembered on the device with recent colleagues one tap away. A reading outside the band turns the main button
   into Choose action; the list of actions replaces the keypad, with a note. After saving: a reminder to recheck in 30
   minutes, and the later reading is linked as the recheck. The round ends with what was read and what is still out.
3. Unit history: a chart with the limits drawn in, lowest, average, highest and out-of-range count, then the readings.
4. Log: by day, filtered by out of range or missing recheck. Shared as a PDF to print and sign, CSV or text.
5. Checklist: opening and closing tasks (user-defined), each ticked with initials and time, resetting daily by local date.
6. Units: type, name, limits in the display unit, check interval.
7. Settings: kitchen name, initials, scale, reminders, corrective actions, language, backup, delete.

**Decision, 2026-12-23: reference limits are filled in.** The first version left new units without limits until the owner set
them. Typing 5.0 for every fridge was the slowest part of the first run, so the setup now shows each type's common reference limit
beside its count and says to confirm it with the local food code. Tapping Add is that confirmation. A unit saved without limits still
cannot record.

Storage: temperatures are tenths of °C internally, with one more decimal for values typed in °F, so they are shown again exactly as typed. Due =
last reading time + interval, and the board recomputes on app focus.

**Typography / type scales / number treatment:** Large keypad digits (30pt) and a 68pt value display (52 or 40pt on short
screens), both tabular. System sans. Thai, Burmese, Khmer, Arabic and Indian scripts use the line height of their own font: a fixed one
cuts off their marks. `src/ui/Text.tsx` does this for every text.

**Semantic light + dark palettes:** Ice and ember.
- Light: canvas `#EEF3F8`, panel `#FFFFFF`, well `#DEE7F0`, ink `#101B26`, muted `#475665`, rule `#C2CEDA`,
  cold `#0F5B8F`, hot `#A33A12`, ok `#1E6B3A`, out `#AE2328`, due `#8A4B00`, accent `#0F5B8F`, onAccent `#FFFFFF`.
- Dark: canvas `#0A1119`, panel `#121C27`, well `#1A2634`, ink `#E8EFF6`, muted `#A6B4C2`, rule `#2B3A4B`,
  cold `#82BCEB`, hot `#FFA27E`, ok `#7FD19A`, out `#FF9C9C`, due `#FFBA73`, accent `#82BCEB`, onAccent `#061424`.

**Shape / spacing / density:** Full-width unit rows, 72pt tall, with an embedded 8pt band scale. Keypad keys fill the
width, up to 62pt tall with 14pt corners, and never shorter than a full touch target (44pt on iOS, 48dp on Android).

**Art direction, image roles, and sources:** None. The icon is an original thermometer bulb split blue/ember (SVG
in-repo).

**Motion and reduced-motion equivalent:** After saving, the reading marker slides to its place on the
band in 200 ms. With Reduce Motion on it appears in place. Everything else is a system sheet or push transition.

**First run, empty, loading, success, offline, error and recovery states:** First run asks how many fridges, freezers and hot units there are and adds
them in one tap; "Add one myself" opens the form. A unit without limits cannot record and prompts the user to set them. Due
units sort first.

**Platform differences and native components:** iOS form sheet with detents, an Android bottom-sheet-styled modal,
local notifications for rechecks and the share sheet.

**Localization / RTL / dynamic-type checks:** 71 languages, four right to left. Rows wrap their value under the label when
both do not fit; tiles and cards stack at large text sizes, so words are never broken. The keypad keeps its order in RTL (digits are LTR). Large text keeps the
keypad on screen by shrinking the spacing first.

**Screen sizes and rotation:** Content is one centred column of at most 720pt, clear of a camera cutout or navigation bar at the
side. Every key stays in view while typing, also with a recheck note: the keys take the free height first, and short screens
(under 730pt between the system bars) use a smaller number, tighter gaps and one line for the note. Under 610pt, such as 360 x 640, the note also takes the place of the
coloured band, whose message is in the words above it. A phone on its side shows
the reading beside the keys, in three rows with 1 to 9 in their usual places. Turning the phone keeps what was typed.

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
