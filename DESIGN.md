# Design at App Foundry

Every app owns its design in `apps/<app>/DESIGN.md` or `apps/ideas/<app>/DESIGN.md`. It describes how the real user does the job, what makes the app recognizable, and which principles should endure as devices and conventions change.

## Shared foundation (non-negotiable)

- **Jobs first:** one clear primary action in the first screen; empty, success, error and offline states get proper design.
- **Navigation:** respect iOS system navigation/controls and Android Material conventions. Apple Liquid Glass belongs primarily to navigation and control chrome, **not** as blurred decoration behind content. Do not imitate glass using hard-to-read overlays.
- **Icons and concise controls:** one symbol vocabulary, `@foundry/icons` (SF Symbols on iOS, Material Symbols on Android). Every action carries a symbol, and button labels have one to three words. Each screen needs a visual anchor, not just text and fields. See [icons and concise controls](docs/design/ICONS-AND-CONTROLS.md).
- **Accessibility:** scale fonts, semantic labels, visible focus, text not conveyed only by color, adequate contrast, 44pt iOS / 48dp Android targets, comfortable RTL adaptations, and reduced motion.
- **Adaptivity:** small iPhones, larger tablets, landscape, dark mode, large-text users, keyboard and safe areas.
- **Privacy:** ask only for capabilities the user needs, at the time needed. No deceptive urgency or compulsory streaks.
- **Truth:** no fake health efficacy, finance accuracy claims, notification promises or purchase functionality in demo screens.

## Differentiation contract

Each app must vary in **at least four of six dimensions**: (1) information hierarchy; (2) screen composition; (3) typography; (4) shape and density; (5) illustration/imagery style; (6) motion and interaction. **Palette swaps alone do not count.** A shared component may carry behavior and accessibility, but not a distinctive consumer identity.

The 10 design directions, their day/night palettes, interaction DNA, and code tokens live in `packages/design-system/src/index.ts`. They are concepts, not app names or approved trademarks. Open the gallery at `apps/starter` and browse one direction per app. The detailed briefs live in [docs/design/INDEX.md](docs/design/INDEX.md).

## What is current in 2026 (and what is timeless)

Apple's recent Liquid Glass guidance distinguishes floating controls from branded content; Android Material 3 offers adaptive, accessible semantic colors and familiar component behavior. Neither platform requires every app to look identical. "Trending" decoration should never outrank use-case clarity, performance or readability. See [sources and platform rules](docs/design/PLATFORMS-2026.md).

## New app design flow

1. Validate a job and audience. Copy the [app design brief template](docs/templates/APP-DESIGN-BRIEF.md) to the app's `DESIGN.md` and define how to tell if the workflow beats the user's current alternative.
2. Pick or create a genuinely different visual direction; explain why its information architecture suits the target user.
3. Define semantic light/dark colors, type, spacing, shape, content behavior, motion and **anti-patterns**.
4. Prototype the full primary task and its recovery paths. Observe target users completing the task without coaching and measure success, time, and errors against the app's targets.
5. Compare screenshots to the closest alternatives and sibling apps. Inspect typography, spacing, alignment, copy, and visuals in the actual app at real device sizes.
6. Complete the [design quality gate](docs/design/QUALITY-GATE.md), including contrast, screen readers, large text, and every supported theme and layout. Verify [performance and release evidence](docs/RELEASE.md) on the signed candidate.

**Stop condition:** if two apps can swap palettes and still look or behave nearly identical, redesign before release.

## Original art and imagery

Define what the art should help the user see, understand, or feel and where it belongs in the app. Use the Codex `imagegen` skill with the built-in image tool for original raster illustrations, photography, textures, and visual studies when they serve that purpose. Use native controls and live text for the interface. Use vectors for simple geometry or to extend an existing vector system.

Review selected art in the running app. Check the smallest display size, crop, dark mode, contrast, unwanted text, and resemblance to protected brands or other apps. Record sources and usage rights for references and assets. Export only the sizes needed, compress them, and measure their effect on startup, memory, and download size. Store screenshots and QA captures come from the actual candidate.


## Idea Lab is not a consumer design system

The 100 new `apps/ideas/*` packages currently use a **shared research UX renderer** with category-based color tokens and workflow-specific composition. This enables real user testing of a specific job; it does **not** meet the standard of distinct production brands for each app.

Before promoting an idea to a consumer release:
1. Write the app's `DESIGN.md` using `docs/templates/APP-DESIGN-BRIEF.md`.
2. Replace the generic renderer with a first-screen experience optimized for its specific user task.
3. Validate novelty against competing screenshots and App Store Guideline 4.3.
4. Verify accessibility, dark mode, platform conventions, user delight and the full data lifecycle on real devices.

A palette swap or changing the app name is never an acceptable differentiation strategy.

## Promoted proof-of-work: Counter Close

[Counter Close design contract](docs/design/apps/cash-float-count.md) is the first idea-portfolio application to replace the shared research renderer with a bespoke first-screen experience. Its distinctive contribution is **physical-count-first, POS-compare-second** cash reconciliation with mono-aligned receipt records. Engineering completion is not proof of merchant demand or a clearance to publish.

## Second independent product — Hours Left

[Hours Left design](docs/design/apps/freelance-retainer-hours.md) is a dedicated prepaid-hour reconciliation experience. It uses warm-ivory/indigo editorial typography, an exact time-consumption strip and dated debit/credit ledger. This is deliberately distinct from Counter Close's receipt-first physical cash counting. A color swap alone would not be distinct.

## Third independent visual mechanism — Folio

[Invoice Reference Ledger design](docs/design/apps/invoice-number-ledger.md): typography-first number register in warm paper and sienna, with a press-stamped next reference, status-filtered entries and transparent missing-range reconciliation. It is deliberately distinct from Counter Close's green receipt and Hours Left's indigo hours bar. Do not make it an invoice-generator clone or falsely suggest a cryptographic audit trail.
