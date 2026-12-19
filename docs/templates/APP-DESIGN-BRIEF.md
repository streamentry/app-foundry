# [App name] — product-specific design brief

Save this document as `DESIGN.md` at the app root. Mark design assumptions and sketch-stage decisions clearly.

**Audience / accessibility needs:**

**One job the first screen must accomplish:**

**Current alternative, point of improvement, and competitor screenshots:**

**Design thesis and enduring principles:** What should still be recognizable in decades? Which details can evolve with the platform?

**Distinct content hierarchy / primary action flow:**

**Typography / type scales / number treatment:**

**Semantic light + dark palettes:**

**Shape / spacing / density:**

**Icons and controls:** Which `@foundry/icons` symbols anchor the main screens, the icon color roles and weights, which actions are icon-only, and the visual anchor above the fold on each screen. Follow [icons and concise controls](../design/ICONS-AND-CONTROLS.md): button labels of one to three words, no text glyphs as icons.

**Art direction, image roles, and sources:** Describe intended use, original or licensed references, any use of the Codex `imagegen` skill, and how to judge imagery in the app.

**Motion and reduced-motion equivalent:**

**First run, empty, loading, success, offline, error and recovery states:**

**Platform differences and native components:**

**Localization / RTL / dynamic-type checks:**

**Usability targets:** Define unaided task success, time, errors, and what improves on the current alternative. Observe five target users for a first release or a major workflow redesign.

**Three design anti-patterns / explicit do-not-copy list:**

**Usage statistics and privacy disclosure:** Where `<TelemetryProvider>` wraps the root, where the "Share anonymous usage statistics" switch sits in Settings (on by default, see `docs/TELEMETRY.md`), which coarse feature events the app registers (constant names only, never user content), and the privacy text: the canonical wording in the privacy page, store listing, review notes and in-app "Your data" text.

**Date, owner and design-review evidence:**

## Performance budgets

Replace each `null` with the numeric limit for the platform before implementation. Describe why the limits suit the user. Specify the physical devices, dataset, and flows. Keep this heading and JSON field names for `npm run release:check`. See `docs/RELEASE.md` for the measurement protocol.

```json
{
  "ios": {
    "coldStartP90Ms": null,
    "feedbackP95Ms": null,
    "slowFramesPercent": null,
    "peakMemoryMiB": null,
    "downloadMiB": null
  },
  "android": {
    "coldStartP90Ms": null,
    "feedbackP95Ms": null,
    "slowFramesPercent": null,
    "peakMemoryMiB": null,
    "downloadMiB": null
  }
}
```
