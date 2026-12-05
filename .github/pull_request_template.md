## User outcome and acceptance criteria

Link the app's `DESIGN.md`. Describe the task, the current alternative, and how to tell that the change improves the result. For a shared change, list the affected apps and regression risks.

## Automated checks

- [ ] `npm run check`
- [ ] `npm run lint`
- [ ] `npm run doctor`
- [ ] Formatting and affected app bundles

Link observed results and identify checks that are inapplicable or pending.

## UX, design and device QA

Link the app's `QA-checklist.md`, actual screenshots, and flow results, with device, OS, theme, accessibility settings, and build. Include the [design and UX review](../docs/design/QUALITY-GATE.md) and measured usability and performance where affected. Record failures, fixes, and retests.

## Risks and recovery

Cover data migrations, privacy and security, recovery, and untested paths.

## Store release only

- [ ] Signed build artifacts and the source revision match the [release checklist](../docs/RELEASE.md) evidence.
- [ ] The completed app checklist retains every [master QA rubric](../QA-checklist-master.md), with evidence and a score strictly above 9/10 for each one.
- [ ] Independent QA is complete with zero open defects and passing performance budgets on each supported platform.
- [ ] `npm run release:check -- <app-path> <evidence.json>` passes and there is explicit human authorization for the artifacts being submitted.
