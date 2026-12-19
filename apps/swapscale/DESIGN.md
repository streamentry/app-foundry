# Swapscale — design brief

**Store title:** Unit Converter: Swapscale · **Bundle:** `app.runlumi.tiniapps.swapscale` · free, offline, no account.
Origin: ASO cohort rank 6 (`docs/research/2026-12-13-offline-aso-top20.md`), keyword `unit converter`; research app
`apps/ideas/unit-converter` (renderer prototype, not reused). Market check: `docs/research/2026-12-19-swapscale-market.md`.
Status: first build. Every decision below is untested with real users; the name is a hypothesis, not a cleared brand.

## Audience and accessibility

Home cooks following foreign recipes, travellers reading temperatures, speeds and fuel figures abroad, students and
DIYers. Mostly one-handed, short sessions, often without a signal. Needs: large result text, 48 pt keys, Dynamic Type
outside the two big numbers (they cap at 1.3× and shrink to fit), VoiceOver/TalkBack labels that say side, unit name
and value ("To, Inches, 4.92126"), RTL text flow in Arabic and Hebrew with numbers and the keypad kept left to right.

## Job and success

Turn one amount into the unit you need in under three seconds from launch, and see the other units without extra
taps. Success: the answer is readable while typing; nothing (ads, keyboard, prompts, network) covers it.

## Thesis

**Enamel gauge.** Two white enamel plates on instrument grey, joined by one orange swap disc on their seam. The
target value and the selected unit are the only orange things on screen. Under the plates, a ladder lists the amount
in every other unit of the category, so the most common follow-up ("and in tablespoons?") needs no tap at all.

## Information architecture and primary interaction

One screen: category rail (11 icon chips, the selected one scrolled into view) + Settings button → From plate → swap disc → To plate → "All units" ladder →
keypad. Unit picker is a modal list (tap a plate); Settings is a pushed screen (precision 4/6/10 significant digits,
Privacy, Support, Terms). Interaction: type on the built-in keypad (7-8-9 on top; tall delete and clear keys in the
trailing column; ± for temperature, 00 elsewhere); the result updates on every key. Tapping a ladder row makes it the target.
Picking the other plate's unit swaps the pair. Swap carries the shown result over as the new amount. Each category
remembers its last pair; the amount is kept across categories.

## Composition, typography, colour, shape

- Phone portrait: rail, scrolling plates + ladder, keypad pinned to the bottom (key height scales 44–60 pt with the
  screen). Width ≥ 640 pt in landscape (iPad, large phones): plates + ladder left, keypad right.
- Numbers: system face with lining tabular figures; From 40 pt semibold, To 46 pt bold in signal orange. Labels:
  system 13–17 pt. Captions upper-case only in scripts with case.
- Light: ground #EDF0F3, plate #FFFFFF, ink #121820, muted #4D5866, signal #B83A0B (5.8:1 on white), warn #8A4B00.
  Dark: ground #0D1116, plate #171D25, ink #EEF2F6, muted #A9B4C1, signal #FF8E57, warn #FFC27A. All text pairs ≥ 4.5:1.
- Plates 22 pt radius with a soft shadow (the one raised surface); keys 14 pt; symbol tiles 10 pt; chips are pills.

## Imagery and icons

`@foundry/icons` only, outline weight, monochrome: ruler, weight, drop, thermometer, area, gauge, clock, data,
pressure, bolt, fuel (categories); swapVertical, erase, clearEntry, plusMinus, check, chevronDown, settings, privacy,
info, document, offline. Each unit's international symbol sits in a rounded tile as the row's leading visual (filled
orange when selected). App icon: two white plates on ink with the orange swap disc on the seam; no text. No
illustrations, no mascots.

## Motion and haptics

No decorative animation; values change in place. Selection haptic on category, unit, swap and precision changes; none
per digit, none on errors. Reduced motion: nothing to reduce.

## States

- First launch: Length, 1 cm → in, ladder filled. No onboarding.
- Typing: up to 12 digits; extra keys are ignored. A trailing decimal mark stays visible while typing.
- Zero fuel figure: the result shows "—" with a warning symbol and "No value for zero"; the ladder shows "—".
- Temperature below absolute zero: the converted number is still shown, with a warning symbol and "Below absolute zero".
- Very large or small results switch to "1.23 × 10¹²" so plates never overflow.
- Saved state unreadable: kept once under `swapscale.state.v1.unreadable`, defaults open. Only preferences are stored,
  so there is nothing to back up or export (recorded per AGENTS.md: stateless tool).
- Review request: after conversions on three distinct local days, at most once per version and per 120 days, six
  seconds after the last input (never at launch, in the picker or in Settings). See `src/review.ts`.

## Large text and languages

34 languages (`src/i18n/pick.ts`), typed tables, English fallback; unit names are list labels and never inflected by
number. Decimal and group marks follow the device region; digits stay Western 0–9 to match the keypad. Category chips
scroll, so long names (German, Finnish) never truncate. Translations by model translators, reviewed for completeness
and argument use by the commander; native-speaker review pending.

## Platform differences

iOS: modal unit sheet with a Done button, stack header for Settings with swipe-back. Android: system back closes the
sheet and Settings; edge-to-edge. Both: system light/dark.

## Distinctness

Against the closest Foundry apps — Gridwell (number pad + grid), UnitMinute (billing ledger): (1) hierarchy — two
values and a ladder, no records or board; (2) composition — stacked plates joined by an overlapping disc; (3)
typography — sans tabular numbers vs Gridwell's serif digits; (4) shape — pills, tiles and raised plates vs square
grid; (5) colour — instrument grey + orange signal vs paper + blue pencil. Against store converters (Unit Converter –
Best Unit App, CalConvert, ClevCalc): no ads over the keys, all units visible at once instead of one result, no
subscription gate, no system keyboard covering the answer.

## Anti-patterns

Ads, interstitials, paywalls (launches free), currency with stale rates, a system keyboard over the result, "most
accurate" or calibration claims, onboarding carousels, custom rating dialogs, any network call except the anonymous usage statistics (the Settings switch).

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Flow: cold launch to a converted value,
30 key presses, 10 category switches, 5 swaps. Not yet measured on signed builds.

```json
{
  "ios": { "coldStartP90Ms": 1200, "feedbackP95Ms": 50, "slowFramesPercent": 2, "peakMemoryMiB": 150, "downloadMiB": 25 },
  "android": { "coldStartP90Ms": 1800, "feedbackP95Ms": 80, "slowFramesPercent": 4, "peakMemoryMiB": 200, "downloadMiB": 30 }
}
```
