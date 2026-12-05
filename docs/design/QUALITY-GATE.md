# Design and UX review

Review each signed release candidate against its own `DESIGN.md`. Open a defect for every failed criterion and retest fixes on the new candidate.

1. **Useful on first launch.** A target user recognizes the main action, finishes the job without coaching, and can explain the result. Record completion, time, and errors against the declared targets and current alternative. Observe five target users on a first release or a major change to the primary workflow.
2. **Distinct and coherent.** Compare the first screen and main flow to sibling apps and the closest competitors. Review the brief's four dimensions of difference. At normal size, inspect hierarchy, rhythm, type, alignment, spacing, icon legibility, and the fit of every image. Check art for artifacts and verify usage rights.
3. **Icons and concise controls.** Check every screen against [icons and concise controls](ICONS-AND-CONTROLS.md). Each action carries a platform symbol, button labels have one to three words, one action dominates, empty states show a symbol and one line, and no screen is only text and fields.
4. **Native interaction.** Verify back and dismissal, keyboard, modal sheets, permissions, haptics, focus, and safe areas on each supported OS. Keep actions responsive, consistent, and reversible where practical.
5. **Legible and operable.** Test VoiceOver and TalkBack where supported. Check labels, roles, reading order, focus return, 44pt iOS and 48dp Android targets, text scaling, contrast, and status cues beyond color.
6. **Layout and localization.** Verify the smallest supported phone, supported tablets and orientations, light and dark themes, large text, long translations, RTL, and reduced motion.
7. **States and recovery.** Exercise clean and returning launches, loading, empty, populated, success, cancel, offline, error, permission denial, and destructive confirmation. For paid apps, test purchase, cancellation, restoration, expiry, and interruption.
8. **Language and trust.** Read every shipping string in context. Fix unclear instructions, typos, truncation, unexplained status, and misleading claims. Preserve truthful financial, health, child, and pet care language. Keep controls and essential content readable without imagery or animation.
9. **Evidence.** Record actual device captures, usability results, supported configurations, and a dated independent review for the exact build. Use the [release checklist](../RELEASE.md) to record physical device checks, performance results, and zero open defects.

### Automated vs manual

`packages/design-system/tests/themes.test.mjs` checks authored palette pairs and identity diversity. A human verifies rendered contrast, dark-mode legibility, type behavior, screen reader behavior, and platform material effects on devices.
