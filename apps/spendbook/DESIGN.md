# Spendbook — design brief

**Store title:** Expense Tracker: Spendbook · **Bundle:** `app.runlumi.tiniapps.spendbook` · free, offline, no account.
Origin: ASO cohort rank 5 (`docs/research/2026-12-13-offline-aso-top20.md`), keyword `offline expense tracker`.
Replaces the prototype `apps/ideas/offline-expense-tracker` as the store product.

## Audience and accessibility

Adults and teenagers who want to know where the month's money went, often one-handed and in a hurry (at a till, on a
train). Many distrust linking a bank. Large controls (48 pt targets), VoiceOver reads each expense and the budget
status in words, Dynamic Type works everywhere, figures use tabular digits, and status is never colour alone.

## Job and success

Record an expense in under five seconds and see, at a glance, what has been spent and what is left. Success: Add
expense is one tap from launch with the keypad already open, the month total and budget status are the first thing
seen, and no amount ever changes meaning after it is saved.

## Thesis

**A ledger page.** Warm cream paper and deep green ink, with the month's total as one large figure and everything
else ruled beneath it. Calm, trustworthy, a little old-fashioned on purpose: it should feel like a well-kept book, not
a fintech dashboard. Competitors lead with bank links, ads, subscriptions and upsells; Spendbook is a notebook.

## Information architecture and primary interaction

Home: title and Settings icon, a month switcher, a hero card (spent, budget bar with status, one muted line comparing
with last month through the same day), a category breakdown (top five bars), then expenses grouped by day, with a
floating Add expense button. Add: a large amount field, a Recent row (up to four one-tap repeats of recent
category/note/amount combinations, new expenses only; a pick fills the form, nothing saves until Save), category chips,
a day stepper, an optional note, Save (and Delete when editing). Settings: monthly budget,
currency, export CSV, delete all, About. Interaction: tap Add, type, pick, Save.

## Composition, typography, colour, shape

- Hero figure 46 pt bold with tabular digits; amount entry 44 pt; rows 17 pt. Avenir Next / sans-serif-medium throughout.
- Light: bg #F3F1E8, card #FCFBF6, ink #1B2A21, accent green #1E6B49, warn #A8301E. Dark: bg #0E1511, card #16201A,
  ink #E5EEE7, accent #7FD1A2, warn #FFB4A6. All text pairs at least 4.5:1, bars at least 3:1 (`tests/palette.test.mjs`).
- Cards with 16–24 pt radii and a hairline border; no shadows. Accent only for the primary action and money-kept status.

## Imagery and icons

`@foundry/icons` only: category glyphs (food, home, travel, bills, health, fun, cart, tag), add, edit, delete,
calendar, warning, ok, soon, settings, exportTable, privacy, info. Outline weight, tinted-circle backgrounds for
rows. App icon: three ruled ledger lines and a coin on green. No illustrations or stock imagery.

## Motion and haptics

No decorative motion. Selection haptic when switching month or currency, success haptic on save. Reduced motion:
nothing to reduce.

## States

- Empty month: receipt symbol, "Nothing spent yet", one line. The Add expense button is always visible.
- Budget: none shows the daily average; under 85% "left"; 85% to 100% "left" with a clock symbol; over shows "Over by" with a warning symbol and red.
- Bad amount: Save is disabled and a message shows the expected shape. Too many decimals is rejected, never rounded.
- Currency locked once any expense exists (an alert explains); export, delete all, then switch.
- Undo: deleting one expense or all of them shows an ink bar (delete symbol, "Expense deleted" / "N expenses deleted",
  Undo) above the Add button or at the foot of Settings for 10 s. Undo is in memory only and is dropped when the
  currency changes, so restored amounts never change meaning. Alerts say "You can undo it for 10 seconds".
- Month comparison: hidden when last month has no expenses; chevron up/down or ok symbol plus "more than" / "less
  than" / "Same as" in muted ink, never warning red (it is information, not judgement).
- Large text: at font scale ≥ 1.35 breakdown rows stack (name and amount, bar below) with no fixed widths.
- Screen readers: after Save, "Saved: Food, Lunch, $12.50, today" (or "Updated: …") is announced; after a delete,
  iOS announces "Expense deleted" and Android reads the undo bar's live region.
- Saved data unreadable: ignored, defaults load, the stored value is not overwritten until the user saves something.

## Platform differences

iOS: Avenir Next, SF Symbols, decimal pad, modal sheet for Add. Android: sans-serif-medium, Material Symbols,
edge-to-edge. iPad: content stays in a 640 pt column.

## Anti-patterns

No bank linking, accounts, ads, subscriptions, upsells, push marketing, AI "insights", currency conversion or
financial advice. No streaks or badges. Totals never mix currencies.

## Differences from the closest Foundry apps and competitors

Versus Foundry's list-and-form apps: one dominant figure and one dominant action, a month-first hierarchy. Versus
Mint-style and bank-linked trackers: no account or link; hierarchy is the month total, composition is a ruled ledger,
typography is tabular figures, shape is soft cards, interaction is keypad-first entry.

## Numeric budgets (signed release builds)

```json
{ "coldLaunchToFirstUsableActionMs": 1500, "inputFeedbackMs": 100, "slowFramesPct": 2, "peakMemoryMB": 200, "downloadSizeMB": 25 }
```
