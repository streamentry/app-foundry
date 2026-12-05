# Shift Calendar — app design brief

Product direction lives in `docs/design/apps/shift-calendar.md` (Signal: crisp cobalt, editorial time rails, compact layout, hard corners). This file records app-owned decisions that sit on top of it.

## Icons

Symbols come only from `@foundry/icons` (SF Symbols on iOS, Material Symbols on Android), drawn in the app's own palette roles: `accent` for decoration, `ink` on the filled hero, `muted` for status that is not a call to action. Semibold in controls, regular for decoration. The app uses its own `Action`, `IconAction`, `SymbolBadge` and `EmptyState` in `src/ui/components.tsx`, not `@foundry/mobile-kit`.

- **Shift types** always pair a symbol with a letter or word, never color alone: Day `sun`, Evening `sunrise` (closest to sunset), Night `moon`, Day off `home`. Shown in the week strip, month cells, shift cards, badges, the shift-type picker and the "next shift" hero.
- **Icon-only (48pt, labelled):** settings, previous/next chevrons, jump to today (`today`, shown only when another day is selected), remove entry (`delete`, danger color, in the edit header).
- **Icon + short label:** Add shift (`add`), Edit shift (`edit`), Fill rotation (`swap`), Save shift (`save`), Add rotation (`add`), Turn on/off reminders (`bell`), Export CSV (`exportTable`), Delete all shifts (`delete`, destructive, still behind an Alert), Try again (`restore`). Longer names live in `accessibilityLabel`.
- **Empty states:** a tinted circle with `calendar`, one line and the primary action. The hero shows the same circle when nothing is upcoming.
- **Reminders status** is `bell` + "On", or `conceal` + "Off".
- No text glyphs or emoji as icons. Wanted registry addition: a dedicated sunset symbol for Evening.
