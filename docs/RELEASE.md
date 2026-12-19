# App release checklist

Use this gate for each first release and update. Each rubric in the app's QA checklist must score strictly above 9/10. A score of 9 fails. Any known defect blocks release, including a visual, copy, or interaction defect. Failed checks, unexplained warnings in the candidate, untested supported paths, and missing evidence also block release. Fix the issue or remove the affected feature and update the store claims, then verify the new candidate. Record which conditional checks genuinely do not apply and why.

For the build, upload, listing and App Review commands, see [Publish an iOS app from the command line](PUBLISH-IOS.md).

## Set up the app checklist

Before building the app, copy [the QA checklist master](../QA-checklist-master.md) into the app as `QA-checklist.md`. For an existing app, refresh the copy against the master and keep its app-specific checks. Commit the checklist with the source. Keep `QA.md` or test reports as supporting evidence where applicable.

```sh
cp -n QA-checklist-master.md apps/acrefolio/QA-checklist.md
```

For each release candidate, copy the committed app checklist to the evidence folder outside the source checkout. Record the actual build references and complete every case. Link observed results for each rubric, have an independent reviewer verify the results and scores, and fix every check that falls short. Keep the completed Markdown beside the release evidence JSON and set `qaChecklist` in the JSON to its file path relative to the JSON, for example `QA-checklist.md`.

## Prepare the candidate

- [ ] Build from a clean Git revision. Record the source commit and the version, build number, app identifier, and artifact reference for each signed candidate. Test installs produced from the exact artifacts proposed for public release.
- [ ] Build the candidate with the telemetry configuration. Local store builds (`scripts/store/local-build.sh`) need `TELEMETRY_ENDPOINT`, `TELEMETRY_KEY` and `TELEMETRY_KID` in the shell or `key-backups/telemetry.env`; EAS builds need the `EXPO_PUBLIC_TELEMETRY_*` variables in the `production` EAS environment ([TELEMETRY.md](TELEMETRY.md#build-configuration)). A build without them sends nothing and hides the Settings switch, so it does not match the privacy label. Never print or commit a key. Record that the candidate carries the configuration (`node scripts/telemetry-env.mjs --check`, which prints no values).
- [ ] Confirm the privacy label matches the build: App Privacy says Data Not Linked to You: Usage Data (Product Interaction) and Identifiers (Device ID), nothing used to track; Play Data safety says App interactions and Device or other IDs, collected, not shared, encrypted in transit, purpose Analytics; `NSPrivacyCollectedDataTypes`, the privacy page, store text in every locale and in-app text use the canonical wording in [TELEMETRY.md](TELEMETRY.md#canonical-wording). Never claim "no analytics", "no network requests", "nothing leaves your device" or "Data Not Collected".
- [ ] Review the app's `DESIGN.md` and complete the [design and UX review](design/QUALITY-GATE.md). Keep the actual device screenshots, usability results, and design review. Confirm distinct value, original branding, and a clear quality improvement over the user's current alternative.
- [ ] Run `npm run check`, `npm run lint`, `npm run doctor`, the app's JS bundles for its supported platforms, and relevant regression checks. Include the passing results for this commit. Record scoped formatting results while the repo has existing formatting debt.
- [ ] On physical devices for each supported OS, test the main workflow, clean install, update from the current release if one exists, offline behavior, restart, and recovery. Exercise SQLite persistence, permissions, notifications, import, restore, export, deletion, and purchases where offered. Use representative hardware, including the slow end of support, and record device models, OS versions, expected outcomes, observed outcomes, and evidence.
- [ ] Measure and pass every performance budget. Compare like for like against the previous release where available. Diagnose and fix regressions before asking for approval.
- [ ] Review security, privacy, data recovery, bundle and package IDs, signing, release permissions, billing where offered, and current store policy and disclosures. Verify metadata, screenshots, supported languages, support, and age rating. Store copy and captures must match the candidate. Document the owner and recovery plan, including what to do if reverting the app would conflict with a data migration.
- [ ] Have an independent reviewer check the completed QA checklist, evidence, and scores. Require strictly above 9/10 for every rubric. Close and retest every finding and record zero open defects for the candidate. Obtain explicit human authorization for publication of the exact build numbers.

## Measure performance on the signed build

Set numeric limits under `## Performance budgets` in `DESIGN.md` using the JSON block in the [app design brief template](templates/APP-DESIGN-BRIEF.md). Declare the physical devices, refresh rates, and representative data before implementation. Use a release configuration and cover a normal and a demanding dataset. Record the tool, settings, raw measurements, and the worst result across the selected devices and datasets for each platform. Repeat comparable scenarios from the prior release. Keep the budgets fixed during release QA.

| Evidence field | What to measure |
| --- | --- |
| `coldStartP90Ms` | From launch with the process stopped until the primary action accepts input and essential data is visible. Use at least 10 cold launches per scenario. |
| `feedbackP95Ms` | From input to the first visible response on the core flow. Sample at least 20 interactions per scenario, including repeated actions. Verify the full operation completes and persists correctly. |
| `slowFramesPercent` | Percentage of frames that miss the device's frame deadline during a representative scroll, gesture, or transition. Repeat the scenario three times. |
| `peakMemoryMiB` | Peak memory during the core flow with realistic data, including a repeated open and close cycle to detect growth. |
| `downloadMiB` | Size of the release download for the device or a documented equivalent when only the signed artifact is available. Use the same method when comparing releases. |

## Record evidence and run preflight

Keep a JSON record outside the source checkout with links or artifact references for the observed results. Set `passed` only after checking those results. `defectReview` links to the review and the closed findings. `approval` links to the separate human authorization. Keep private user data and signing material out of evidence.

Start with [the release evidence template](templates/RELEASE-EVIDENCE.json). Fill the platform records for every mobile platform supported in the app's Expo config. Enter build numbers as strings and measurements in the units above. The preflight reads the limits directly from `DESIGN.md`.

```sh
npm run release:check -- apps/acrefolio /path/to/completed-release-evidence.json
```

Run the preflight at the candidate commit from a clean checkout. It checks for the app brief, committed app QA checklist, completed cases, scores above 9 in every rubric, matching source and build references, measured values within their limits, a passing `telemetry` record (configuration carried by the signed build, privacy label and store text matching `TELEMETRY.md`), and an empty open defects list. Reviewers must inspect the linked material and verify the judgments and measurements. After any change to the candidate, verify the new commit and artifacts. Upload only the artifacts that received explicit human authorization under `AGENTS.md`.
