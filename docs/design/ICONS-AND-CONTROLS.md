# Icons and concise controls

Foundry apps are tools people use with one hand, often mid-task. A screen of plain text fields and sentence-length buttons reads as paperwork, not a tool. These rules make every app scannable at a glance while keeping its own identity. They apply to shipped apps, new apps and research prototypes.

## The icon set

- Use **`@foundry/icons`** and nothing else. It renders the platform's own symbols through `expo-symbols`: **SF Symbols on iOS, Material Symbols on Android**. People already know these shapes from the system and from Apple's and Google's own apps, and they follow the platform's weight and optical sizing.
- Ask for meaning, not a glyph: `<Icon name="delete" … />`, `<IconButton icon="edit" … />`. The registry in `packages/icons/src/registry.ts` maps each name to both platforms, so one action looks the same in every Foundry app.
- Need a symbol that is not in the registry? Add a name there with both platform names and run `npm run glyphs -w @foundry/icons`. `npm test -w @foundry/icons` checks every entry against the real SF Symbols and Material Symbols lists.
- Do not add another icon library or custom PNG/SVG icons for standard actions, and never use emoji or text glyphs (`+`, `←`, `→`, `✓`, `×`) as icons. Original illustration and brand art are separate (see the app's `DESIGN.md` and the imagery rules in `docs/design/`).

## Rules

1. **Every action gets a symbol.** Primary actions, row actions and toolbar actions all carry an icon.
2. **Icon-only for universal actions.** Add, edit, delete, share, close, settings, search, undo, reveal and play/stop use `IconButton`. Its `label` is required: screen readers announce it. Everything else pairs an icon with a short label (`Tap icon="backup" label="Backup"`).
3. **Labels are one to three words, verb first.** "Save", "Add entry", "Export CSV". No sentences, no explanations inside buttons, no "· change date". Put the longer spoken name in `accessibilityLabel` and any extra explanation in `accessibilityHint`. `npm run ui:copy` fails on literal button labels over three words or labels that start with a text glyph.
4. **One dominant action per screen.** Exactly one filled primary button (or primary `IconButton`) per view. Secondary actions are quiet or plain.
5. **A visual anchor above the fold.** Every screen shows at least one non-text element near the top: a large figure, a domain symbol, a chart, a status mark or real imagery. A title over a stack of text fields is not enough.
6. **Empty states show, then ask.** A symbol, one short line and the primary action. No paragraph of instructions.
7. **Choose the right control before a text field.** Use date and time pickers, segmented chips, steppers, toggles and menus for anything with known values. Group related fields. Give fields a leading symbol when it speeds scanning (search, notes, money).
8. **Status is never color alone.** Pair a status color with a symbol and a word (`overdue` icon + "Overdue").
9. **Cut copy to the job.** Helper text is one short sentence at most. State a legal or safety disclaimer once, briefly, at the bottom of the screen where it applies, and keep every claim the app needs to stay honest.
10. **Size and weight with intent.** 17–20pt icons beside 15–17pt text, 22–28pt for standalone icons, larger only for hero art. Use semibold in buttons and regular or light for decoration. Use the app's own palette roles (accent, ink, muted), never a new color for icons alone.

## Accessibility

- Keep 44pt/48dp targets. `IconButton` is 48pt by default and adds hit slop when drawn smaller.
- Decorative icons are hidden from screen readers. An icon beside a visible label adds nothing to read. A standalone icon that carries meaning gets `label`.
- Directional symbols (chevrons, undo) flip in right-to-left layouts.
- Symbols scale with the text they sit beside; never put information only in an icon that a non-sighted user would miss.

## Keep each app distinct

Shared symbols are a vocabulary, not a look. Each app's `DESIGN.md` still decides its icon color roles, weight, where symbols appear and which domain symbol anchors its screens. Two apps with the same buttons but different hierarchy, type and composition are still distinct; two apps that differ only by accent color are not.

## Anti-patterns

- Screens that are only a heading, text fields and full-width text buttons
- Buttons that explain themselves in a sentence
- `+`, `←`, `✓` or emoji standing in for icons
- Several equally loud buttons stacked at the bottom of a screen
- Icon-only buttons for actions without a universal symbol
- Repeating the same disclaimer under every section
- Mixing icon libraries, or SF Symbols on Android
