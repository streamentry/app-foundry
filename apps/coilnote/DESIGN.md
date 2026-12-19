# CoilNote — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Audience and usability statements are **assumptions** until five
target users are observed.

**Audience / accessibility needs:** Residential and light-commercial HVAC technicians standing at a condenser with
gauges attached. They need to read numbers outdoors in bright sun and in attics. They type with a thumb, so they need
large numerals, decimal keypads and high contrast.

**One job the first screen must accomplish:** Start a readings check at a piece of equipment, and see recent visits.

**Current alternative, point of improvement, and competitor screenshots:** Mental arithmetic, a gauge app tied to one
brand of probes, or notes on an invoice. CoilNote turns six entered numbers into superheat, subcooling and temperature
split. Each result shows its working and a plain "within / outside your target" word, and it is saved against the
equipment's history so the next visit has a baseline. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _The manifold, on paper._ A readings screen is split into a low side (blue
rule) and a high side (red rule), echoing the gauge set the tech already holds. Each computed figure appears as a
large readout with its formula underneath. What should endure is that the substituted formula is always visible,
the user sets the targets, and a reading's history is kept per unit.

**Distinct content hierarchy / primary action flow:**

1. Home: equipment list grouped by customer site, with the last visit date and the last superheat and subcooling
   values. Primary action: New check. A search field under the heading filters units by label, site, make, model or
   serial (reusing the same query helper as the unit picker), keeps matching site groups, shows "Showing X of Y
   units", and gives a No matching units state with Clear search so the 300-unit budget stays reachable.
2. Equipment: make, model, serial, kind (split AC, heat pump, package unit, mini-split, furnace, other), refrigerant
   label as free text, metering device (TXV/EEV, fixed orifice, unknown), filter size, location note, targets
   (superheat target ± tolerance, subcooling target ± tolerance, split range min–max) and visit history.
3. Check (modal): the low side takes suction saturation temp (read from the gauge) and suction line temp. The high
   side takes liquid saturation temp and liquid line temp. The air side takes return air and supply air temps.
   Optional fields: outdoor ambient, refrigerant added (oz or g) and notes. Live results: Superheat = suction line −
   suction saturation. Subcooling = liquid saturation − liquid line. Split = return − supply. Each shows a "WITHIN
   TARGET", "HIGH" or "LOW" word, or "NO TARGET SET". Save.
4. Visit detail: read-only, with share as text.
5. Settings: units °F/°C. Values are stored in integer tenths of °F, with display conversion and explicit rounding.

The app does **not** contain pressure–temperature tables, and it does not suggest a charge or a diagnosis. Copy:
"Use your gauge's saturation reading and the equipment manufacturer's targets."

**Typography / type scales / number treatment:** Large tabular readouts (40pt) in the system monospace digits
(`Menlo` on iOS, `monospace` on Android) for computed values. Labels are small caps. Inputs use a decimal pad with a
± key on Android via `numbers-and-punctuation` where needed.

**Semantic light + dark palettes:**

- Light: canvas `#EEF2F5`, panel `#FFFFFF`, well `#E1E8EE`, ink `#0D1620`, muted `#4A5866`, rule `#C3CED8`,
  low `#0A5DA8`, high `#B0262D`, within `#1D6B3F`, outside `#8C4A00`, accent `#0A5DA8`, onAccent `#FFFFFF`.
- Dark: canvas `#0B1118`, panel `#141D27`, well `#1C2733`, ink `#EAF0F6`, muted `#A9B6C3`, rule `#2D3B4A`,
  low `#7DB7F0`, high `#FF9B9F`, within `#7ED7A0`, outside `#FFB86B`, accent `#7DB7F0`, onAccent `#06121F`.

**Shape / spacing / density:** Two side-by-side "gauge" panels on tablets, stacked on phones, each with a 4pt coloured
top rule. Corners are 10pt. Numeric fields are 56pt tall.

**Art direction, image roles, and sources:** No imagery. The icon is an original coil-loop and droplet line mark
(SVG in-repo).

**Motion and reduced-motion equivalent:** Results crossfade at 150ms when an input changes. With reduced motion they
change instantly.

**First run, empty, loading, success, offline, error and recovery states:** The empty state says "Add the first unit
you service". A partially filled check computes only the results whose inputs are present, and the others show "—
needs suction sat + line temp". An invalid number shows an inline error and the save button stays disabled.
Unparseable input is never coerced.

**Platform differences and native components:** Native stack, modal form sheet, keyboard avoiding, the "Done"
accessory on the iOS decimal pad, and Android back to dismiss.

**Localization / RTL / dynamic-type checks:** Decimal separator per locale on input, accepting "." and ",". Large
text stacks the panels.

**Usability targets:** A tech records a full check in under 60 seconds after the equipment exists, with zero
arithmetic errors versus a hand calculation. With 300 units, a unit is found by label, site, make, model or serial
from Home in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No fake gauge dials or skeuomorphic needles.
(2) No "system is undercharged" diagnosis language. (3) Never show a result without its formula.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: home unit search added
with tests over existing `matchesQuery` and grouped results; simulator captures recorded in QA.md. Human review and
five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 300 units and 3,000 visits.
Flow: open the app, open a unit, enter a check, save.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 220,
    "downloadMiB": 40
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 150,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 260,
    "downloadMiB": 45
  }
}
```
