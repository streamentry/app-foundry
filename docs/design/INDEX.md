# Ten product directions: distinct by design

Use these directions as references. The app's own `DESIGN.md` sets the product and performance requirements. Use the [design brief template](../templates/APP-DESIGN-BRIEF.md) to create it and the [design and UX review](QUALITY-GATE.md) to review the signed build.

These are **internal design codenames**, not cleared brand names. The common technical foundation lives in `packages/design-system`. Each profile supplies distinct composition, editorial voice, shape, information priority and motion—not just a fresh accent color.

| Concept | Direction | Visual mechanism | Core user need |
| --- | --- | --- | --- |
| [Shift calendar](apps/shift-calendar.md) | **Signal** · precision editorial | Crisp time rails, hard grids, tabular numerals | Read next shift in seconds |
| [Countdown widget](apps/countdown-widget.md) | **Orbit** · atmospheric minimal | Big solitary number, circular structure | Keep an event emotionally close |
| [Medication checklist](apps/medication-checklist.md) | **Clarity** · clinical calm | One dose/action per surface; explicit statuses | Avoid ambiguous medication records |
| [Baby feeding log](apps/baby-feeding-log.md) | **Nest** · warm tactile | Two oversized logging actions | Log sleep-deprived, one-handed |
| [Plant watering](apps/plant-watering.md) | **Canopy** · botanical editorial | Organic shapes and seasonal hierarchy | Know which plant needs attention |
| [Pet medication](apps/pet-medication.md) | **Companion** · friendly service | Pet identity and treatment timeline | Avoid mixing pets or doses |
| [Mileage log](apps/mileage-log.md) | **Ledger** · technical premium | Dense type, ruled lines, precise digits | Trust and export the records |
| [Warranty tracker](apps/warranty-tracker.md) | **Archive** · paper modernism | Receipt hierarchy, reference numbers | Find proof before warranty expiry |
| [Cleaning schedule](apps/cleaning-schedule.md) | **Tempo** · kinetic clarity | Progress language and task rhythm | Finish a small daily task |
| [Elderly routine](apps/elderly-routine.md) | **Daylight** · dignified humanist | High legibility and chronological focus | Know what happens next calmly |

## Icons and controls

Every app uses one icon vocabulary, `@foundry/icons`: SF Symbols on iOS and Material Symbols on Android, through `expo-symbols`. Read [icons and concise controls](ICONS-AND-CONTROLS.md) before designing a screen. It covers icon-only actions, three-word labels, one dominant action, visual anchors, empty states and the anti-patterns that make screens read as forms.

## What stays the same

Accessibility semantics, touch-target minimums, contrast checks, privacy standards, predictable navigation, motion reduction, safe-area behavior, localization readiness and automated testing.

## What must differ

Opening screen, primary task flow, information density, composition, type voice, brand imagery, motion, and words. Before copying a theme into a new app, perform a resemblance review with leading competing apps.

## Preview

```sh
npm install
npm run start
```

Open the starter gallery, choose a product, toggle day/night. This gallery is a prototype and does **not** replace a real device QA or professional design review.

## First promoted research app

[**Counter Close / Cash Drawer Count**](apps/cash-float-count.md) — receipt-led industrial calm. Physical note/coin counting comes before optional POS reconciliation; separate from the ten original utility design directions and the generic research renderer. Working brand only.

## New independent design direction

[Hours Left / Retainer Hours Ledger](apps/freelance-retainer-hours.md) — indigo editorial ledger with a time-consumption strip and exact remaining hours. **One client, one period, one explainable balance.** The standalone UI is separate from the shared Idea Lab prototype. Research status only.

## Further independently designed app

[**Folio / Invoice Number Ledger (#011)**](apps/invoice-number-ledger.md) — letterpress ledger, sienna paper-stamped reference numbers, manual lifecycle (reserved / issued / void) and true local gap ranges. Bespoke interface; no legal/commercial validation or signed mobile release yet.
