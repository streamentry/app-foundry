# AmpBench — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Electricians and apprentices who need a quick, checkable calculation on site:
Ohm's law, power, or voltage drop on a feeder. They want to keep the calculation with the job for an inspector or
foreman. They need clear inputs, visible working and large result figures.

**One job the first screen must accomplish:** Pick a calculator and get an answer with its working, in two taps.

**Current alternative, point of improvement, and competitor screenshots:** Ad-filled calculator apps that show only
the answer, or code-book apps. AmpBench shows the formula with substituted values and the rounding step, and lets the
user save a calculation to a named job sheet and export it. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _Show your work._ Every result is a short worked derivation: formula, then
substitution, then result, like a clean page in an apprentice's notebook. What should endure is formulas from
physics only, the working always visible, and no code tables.

**Distinct content hierarchy / primary action flow:**

1. Home: three calculator tiles (Ohm's law and power, Voltage drop, Circular mils / AWG), then Recent sheets.
2. Ohm's law and power: enter any two of V, I, R, P and solve for the other two, showing the formula used (for
   example P = V × I, R = V / I). Invalid combinations (zero or negative values where they are not meaningful) give
   an explanatory error.
3. Voltage drop: system (single-phase two-wire or three-phase), conductor material (copper K = 12.9, aluminium
   K = 21.2 Ω·cmil/ft, at about 75°C, shown as an editable constant), AWG/kcmil size or direct circular mils, one-way
   length (ft or m), load current (A), source voltage (V).
   VD = 2·K·I·L / CM for single-phase, VD = √3·K·I·L / CM for three-phase. %VD = VD / V × 100, and voltage at the
   load = V − VD. The user enters an optional % limit (no default code value), and the result reads "WITHIN YOUR
   LIMIT" or "OVER YOUR LIMIT".
4. Circular mils: AWG n (0000 to 40) to diameter d = 0.005 in × 92^((36−n)/39) and CM = (1000·d)². kcmil sizes are
   entered directly (250–1000). The results are shown with this formula, labelled as the ASTM B258 geometric
   definition, without quoting the standard's tables.
5. Save to sheet: name the job and add a note. A sheet is a list of saved calculations (inputs, outputs and the
   formula text snapshot). Share the sheet as text or CSV. With 200 sheets in the budget dataset, **Job sheets**
   has a live search over sheet name, note and saved calculation title or calculator type, plus a Recent / Name A–Z
   sort toggle and a No matching sheets state with Clear search. The Save modal's existing-sheet picker reuses the
   same search so an apprentice does not scroll 200 sheets to save a calculation.
   There is no ampacity, conduit fill or box fill calculator, because those depend on licensed code tables. This is
   stated in the About section.

Store inputs as entered strings plus parsed numbers (floats are fine for physics). Displayed results round to 3
significant figures for volts and amps, with the exact value available on tap.

**Typography / type scales / number treatment:** Monospaced numerals for working lines (`Menlo` on iOS, `monospace`
on Android) and system sans for labels. The result is 40pt with its unit in small caps.

**Semantic light + dark palettes:** Bench amber on graphite.

- Light: canvas `#F2F0EA`, panel `#FFFFFF`, well `#E6E2D8`, ink `#16140F`, muted `#55504A`, rule `#CCC6B9`,
  accent `#8A5A00`, ok `#1E6B3A`, over `#AE2328`, onAccent `#FFFFFF`.
- Dark: canvas `#12110E`, panel `#1C1A16`, well `#26231E`, ink `#F2EEE4`, muted `#B9B2A6`, rule `#3D3931`,
  accent `#F2B33D`, ok `#7FD19A`, over `#FF9C9C`, onAccent `#1A1200`.

**Shape / spacing / density:** Notebook layout, with working lines on a light ruled background (hairline rules every
28pt), 8pt corners and generous line height.

**Art direction, image roles, and sources:** None in the UI. The icon is an original sine wave crossing a resistor
zigzag (SVG in-repo).

**Motion and reduced-motion equivalent:** The working lines appear instantly, because maths should not animate. There
is only the native navigation motion.

**First run, empty, loading, success, offline, error and recovery states:** The empty sheets state is "Saved
calculations appear here". Every input validates (no NaN, Infinity or negatives where invalid) with an inline
message.

**Platform differences and native components:** Native stack, decimal keypad, segmented controls and the share sheet.

**Localization / RTL / dynamic-type checks:** Locale decimal input. Formula lines may wrap and the result never
truncates.

**Usability targets:** An apprentice computes voltage drop for a 100 A, 200 ft, #2 Cu, 240 V single-phase feeder in
under 30 seconds and matches a hand calculation. With 200 job sheets, a sheet is found by name, note or saved
calculation title/type in under 2 seconds, and the Save modal finds an existing target sheet the same way.

**Three design anti-patterns / explicit do-not-copy list:** (1) No ampacity tables or NEC article citations. (2) No
answer without working. (3) No ads, neon "pro" styling or gamification.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: Job sheets search/sort
and Save-target search added with pure `filterSheets` tests; simulator light/dark captures recorded in QA.md. Human
review and five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 200 sheets and 2,000 saved
calculations. Flow: open the app, open voltage drop, edit inputs, save.

```json
{
  "ios": {
    "coldStartP90Ms": 1400,
    "feedbackP95Ms": 80,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 200,
    "downloadMiB": 38
  },
  "android": {
    "coldStartP90Ms": 2000,
    "feedbackP95Ms": 120,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 240,
    "downloadMiB": 42
  }
}
```
