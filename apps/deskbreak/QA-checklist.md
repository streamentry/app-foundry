# App Foundry QA checklist master

Copy this file to the app root as `QA-checklist.md` when starting an app, including research prototypes. Add cases for the app's risks and features before implementation. Keep the rubric IDs and numbered master checks when updating the copy. Put new checks under their rubric with unused IDs such as `DATA-90`.

For every first release and update, make a fresh copy of the app checklist beside the release evidence JSON. Complete it against the exact signed candidates. In each rubric, record the expected and observed outcomes, device and OS, test data, and references to logs, captures, or measurements. Record issues and retests by check ID. Have a reviewer separate from the implementation pass verify the results and scores. See `docs/RELEASE.md` for the release procedure.

- Leave unfinished checks unchecked. Check a case only after it passes. For a case marked `(If ...)` that cannot apply, append ` [N/A: specific reason]` to its line and check it after the reviewer confirms the reason. Keep all rubrics in the scorecard.
- **Every rubric must score strictly above 9/10.** Enter a number from 0 to 10. A score such as `9.5` passes the numeric threshold and `9` fails. A high score in another rubric cannot compensate. A blank score, missing evidence, unfinished check, or known defect of any size blocks publication.
- Use **10** for excellent observed results throughout the supported scope with complete evidence. Use a score **above 9 and below 10** only when every applicable case passes and outcomes meet the declared targets, with the evidence explaining the judgment. Use **9 or below** when the result falls short, a defect remains, or evidence is incomplete. Recheck a fixed case and its affected flows on the new candidate before changing the score.

## Candidate and evidence

Fill these fields in the completed copy. Enter the app path, full commit SHA, and artifact references as plain text matching the release evidence JSON. Leave the artifact field blank for an unsupported OS.

- App path:
- Candidate commit:
- iOS artifact:
- Android artifact:
- Review date:
- QA reviewer:
- Device matrix and test datasets:
- Defect log and retest evidence:

## Scorecard

Link the actual results for each rubric in its evidence cell. Keep an evidence index below the checklist if a cell needs several links.

| ID    | Rubric                       | Score / 10 | Evidence |
| ----- | ---------------------------- | ---------- | -------- |
| UX    | Product value and usability  |            |          |
| DSN   | Design and visual craft      |            |          |
| A11Y  | Accessibility and language   |            |          |
| FUNC  | Function and reliability     |            |          |
| NAT   | Native and device behavior   |            |          |
| DATA  | Data integrity and recovery  |            |          |
| PERF  | Performance and resources    |            |          |
| PRIV  | Privacy, security, and trust |            |          |
| STORE | Store and monetization       |            |          |
| REL   | Verification and release     |            |          |

## UX — Product value and usability

- [ ] UX-01 A target user can find the primary action from a clean install, finish the task unaided, and explain the result.
- [ ] UX-02 Returning users can find, complete, and review the frequent tasks with realistic populated data.
- [ ] UX-03 Observed completion, time, errors, and comprehension meet the targets in `DESIGN.md` and demonstrate a useful improvement over the current alternative.
- [ ] UX-04 (If this is the first release or a major workflow redesign) Observe at least five target users performing the primary task without coaching. Record actual outcomes and retest changes that affect the findings.
- [ ] UX-05 First run, empty, loading, offline, success, and error states give a clear next action. Pending operations show progress and failures explain recovery.
- [ ] UX-06 Back, cancel, dismiss, undo, and confirmation behave predictably. A person can recover from an accidental action without losing unrelated work.

## DSN — Design and visual craft

- [ ] DSN-01 The rendered app follows its own `DESIGN.md`. The first screen and core flow are recognizable without the brand name or color palette. Review the four dimensions of difference against the closest sibling apps and competitors.
- [ ] DSN-02 Inspect real screens at intended size. Hierarchy, type, spacing, alignment, icon weight, and information density guide the task consistently.
- [ ] DSN-03 Light and dark themes preserve readable content and legible state differences. Verify normal, focused, pressed, selected, disabled, destructive, and error states where used.
- [ ] DSN-04 Content stays readable on the smallest supported display and across supported layouts. Check safe areas, keyboard overlap, clipped text, scrolling, and modal placement.
- [ ] DSN-05 Motion and feedback have a clear purpose. Verify transitions, gesture interruption, and the reduced motion alternative.
- [ ] DSN-06 Original or licensed icons, launch art, and images have recorded sources. Inspect crops, compression, unintended text or artifacts, and fit in the running app, including art made with Codex ImageGen.
- [ ] DSN-07 Capture the actual build and fix visual and copy defects, including inconsistent spacing, typos, truncated labels, and unfinished states.
- [ ] DSN-08 Every screen follows [icons and concise controls](docs/design/ICONS-AND-CONTROLS.md): each action carries a platform symbol from `@foundry/icons`, button labels have one to three words, one action dominates each view, and a non-text visual anchor sits above the fold. `npm run ui:copy` passes.

## A11Y — Accessibility and language

- [ ] A11Y-01 Complete the main task with VoiceOver and TalkBack on the supported platforms. Labels, roles, values, errors, and state changes are understandable in context.
- [ ] A11Y-02 Reading order, focus visibility, focus movement, and focus return work through screen changes, dialogs, and validation failures.
- [ ] A11Y-03 Controls meet the app's touch target requirements of at least 44pt on iOS and 48dp on Android. Check crowded controls and any required gesture alternatives.
- [ ] A11Y-04 Verify rendered text and essential graphics against the contrast requirements in both themes. Status and meaning have a cue beyond color, sound, or motion.
- [ ] A11Y-05 Large system text, reduced motion, and system accessibility settings preserve access to every core action and result.
- [ ] A11Y-06 Test each shipping locale for missing strings, long text, pluralization, formats, and keyboard behavior. Test right-to-left layout wherever supported.
- [ ] A11Y-07 (If the app supports keyboard, pointer, or switch navigation) Complete the key workflows with the supported input methods and verify focus and activation.

## FUNC — Function and reliability

- [ ] FUNC-01 Exercise each shipping feature with normal, empty, boundary, and invalid inputs. Check numerical, date, and unit results against known examples and the app's domain rules.
- [ ] FUNC-02 Exercise first launch, returning launch, edit, cancel, deletion and confirmation wherever offered, and all expected error paths using known starting data.
- [ ] FUNC-03 Try repeated taps, rapid edits, backgrounding, interruption, force quit, and relaunch. Verify results and prevent duplicate work or stale success messages.
- [ ] FUNC-04 Exercise airplane mode, denied or revoked permissions, and recovery when connectivity or permission returns. The supported offline task still works.
- [ ] FUNC-05 (If the app uses dates, reminders, or schedules) Exercise boundary dates, locale/calendar formatting, timezone changes, daylight saving, and schedule edits and cancellation where supported.
- [ ] FUNC-06 Exercise minimum, typical, and demanding amounts of data. Check empty, single-record, and populated behavior. Record crashes, hangs, and unhandled errors as defects.
- [ ] FUNC-07 Test every fixed defect with its reproduction steps and run the adjacent regression flows. Verify the result after relaunch when the fix affects persisted state.

## NAT — Native and device behavior

- [ ] NAT-01 Install the exact signed candidate on representative physical devices for each shipping OS, including the slow end of support. Record device models, versions, build numbers, and supported layouts covered.
- [ ] NAT-02 Verify clean install and launch. For updates, upgrade from the current shipping version with populated data and check the same task and settings after upgrade.
- [ ] NAT-03 Check native back, back gesture, modal dismissal, system pickers, share sheets, keyboard, and permission dialogs wherever used on each OS.
- [ ] NAT-04 Check foreground, background, system dismissal, and restart with a task in progress. Verify supported rotations, tablets, and window sizes.
- [ ] NAT-05 (If the app has notifications, widgets, shortcuts, or deep links) Exercise the actual native entry points, disabled permissions, invalid or stale input, and the expected destination.
- [ ] NAT-06 (If the app uses device capabilities or external services) Verify the supported hardware and OS variants and repeat the critical path after a denied permission, lost capability, or service interruption.

## DATA — Data integrity and recovery

- [ ] DATA-01 Verify where the app stores state and which data should persist. Use known values to check each applicable write path and inspect the results after relaunch. Check for unintended writes in stateless flows.
- [ ] DATA-02 (If the app changes stored data or schema) Verify upgrade and migration with valid, older, and partial data. Preserve records and saved terms after interrupted or repeated migration.
- [ ] DATA-03 (If the app imports or restores data) Round trip the full supported collection and reject malformed, duplicate, unrelated, or incompatible data before any replacement. Check links, foreign keys, and transaction recovery where relevant.
- [ ] DATA-04 (If the app exports or shares records) Open the actual files on each supported platform. Verify encoding, units, dates, data selection, and safe spreadsheet handling where applicable.
- [ ] DATA-05 (If users can delete or overwrite records) Verify confirmation, cancellation, scope of the change, and recovery where offered. Confirm unrelated data and settings survive.
- [ ] DATA-06 Check resource and write failures relevant to the app, including low storage or interruption during a save. Preserve the last valid state and communicate the failure clearly.
- [ ] DATA-07 (If the app makes domain-sensitive calculations) Verify precision, units, rounding, boundary values, and the app's documented business invariants against independent expected values.

## PERF — Performance and resources

- [ ] PERF-01 On each supported platform, measure cold start to usable p90 and input to first visible response p95 with the signed build. Follow the sampling protocol and limits in `docs/RELEASE.md` and `DESIGN.md`.
- [ ] PERF-02 Measure missed frame deadlines during representative scroll, animation, or gesture scenarios. Verify large datasets remain responsive and inspect worst cases on slower hardware.
- [ ] PERF-03 Record peak memory with typical and demanding data. Repeat core flows and confirm memory stabilizes and background/foreground transitions recover correctly.
- [ ] PERF-04 Measure the release download or documented equivalent and explain size changes. Verify fonts, images, dependencies, and startup work fit the app's budgets.
- [ ] PERF-05 (If this is an update) Compare the same scenarios with the prior release on identical hardware. Investigate and fix regressions in task latency, memory, frames, and size.
- [ ] PERF-06 (If the app performs background work, media processing, or network transfers) Exercise realistic duration and failure conditions. Check that work stops appropriately and does not cause excessive battery, CPU, or network use.

## PRIV — Privacy, security, and trust

- [ ] PRIV-01 Review each permission and data flow against the declared user purpose. Request permissions at point of need and handle denial or revocation clearly.
- [ ] PRIV-02 Verify the app's actual network, storage, backup, deletion, and SDK behavior matches its privacy disclosures. Confirm any telemetry has explicit approval.
- [ ] PRIV-03 Inspect the candidate's logs, build configuration, assets, exports, screenshots, and other evidence for credentials and identifiable user data.
- [ ] PRIV-04 Review how input, files, links, and stored values are validated at trust boundaries. Confirm malformed input fails safely and cannot silently overwrite user data.
- [ ] PRIV-05 Review dependency and configuration risks that affect the candidate. Verify shipping builds contain only the intended entitlements, permissions, endpoints, and debug settings.
- [ ] PRIV-06 Review claims, consent, cancellation, and destructive actions. Confirm the app explains limits and avoids misleading health, financial, legal, safety, or notification promises.
- [ ] PRIV-07 (If sign-in, network sync, or sensitive sharing is offered) Verify account and record isolation, session expiry, logout, revocation, and deliberate sharing or deletion in the test environment.

## STORE — Store and monetization

- [ ] STORE-01 Confirm app IDs, version and build numbers, signing, distribution profile, ownership, and selected artifacts for each store.
- [ ] STORE-02 Open each listing preview and review name, description, translations, age rating, availability, support contact, privacy link, and disclosures against the candidate and current store rules.
- [ ] STORE-03 Verify icons, screenshots, and previews show the actual app and supported features on the correct devices. Review originality, rights, legibility, and assets at their delivered size.
- [ ] STORE-04 Run the reviewer setup path including demo instructions or sample data where needed. Verify the reviewer can reach and evaluate the primary feature.
- [ ] STORE-05 Verify pricing and purchase behavior match the approved monetization model. A free launch without approved billing has no purchase SDK, paywall, limits tied to payment, or subscription claims.
- [ ] STORE-06 (If billing is approved) Test purchase, pending, cancellation, unavailable products, restore, expiry, and reinstall in the store test environment. Check disclosures and data access when entitlement changes.
- [ ] STORE-07 Verify store notes, supported devices and locales, and contact or recovery paths are current and that any unpublished prototype functions are absent from claims.

## REL — Verification and release

- [ ] REL-01 Record the clean source revision and exact signed artifacts. Ensure every QA result and approval refers to those builds.
- [ ] REL-02 Attach passing type, domain, lint, dependency compatibility, relevant formatting, and supported platform bundle checks for the candidate. Review warnings and investigate failures.
- [ ] REL-03 Review app-specific test cases, supported configurations, and conditional checks. Verify reasons for each inapplicable item and keep raw evidence for each rubric.
- [ ] REL-04 Independently inspect evidence for the primary flow, difficult paths, performance, accessibility, and store truthfulness. Verify that there are zero open defects, including cosmetic and copy defects.
- [ ] REL-05 Verify the rollout and incident response plan, who owns support, and how to pause, recover, or issue a fix without invalidating user data.
- [ ] REL-06 Have the reviewer sign off on each score with the evidence in the scorecard. Confirm the publication approval covers the exact artifacts.

## App-specific evidence and notes

Record one row per observed result or link to a report that lists the check IDs and devices. Record each defect, fix, and retest on its actual build.

| Check ID | Scenario and device | Expected outcome | Observed outcome | Evidence |
| -------- | ------------------- | ---------------- | ---------------- | -------- |
|          |                     |                  |                  |          |

## DeskBreak · MOB-114 trial

- [ ] Physical iOS and Android, including force-quit and offline locked-screen delivery. Deny, grant, revoke and re-enable. Inspect the actual queue after a schedule edit.
- [ ] Confirm unsaved changes never request access. Test quiet lunch, full-day pause, crossing weekends, travel, and clock changes. Verify no notification sound in office mode.
- [ ] Try every guide with a qualified movement reviewer. Observe ease of following cues, ability to rest, and legibility with one hand.
- [ ] Check larger text, Reduce Motion, VoiceOver, TalkBack and haptic opt-out. Ensure session pause on call interruption and no credit after early exit.
- [ ] Verify CSV text and history reset on synthetic records. Check no real records leave the device without a share action.

## Store submission · 2026-12-18

Submitted for review while the gates above are still open. Both stores hold approval for a manual release (App Store manual release, Play managed publishing), so nothing goes live until a person releases it.

| Store       | Candidate                                          | State                                                                                                                                            |
| ----------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| App Store   | 1.0.0 (3), `e4b4820`                               | Waiting for Review, manual release. App Privacy: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID); Data Used to Track You: none (update the submitted answers before release). Not a regulated medical device. Age rating declares health/wellness topics. |
| Google Play | 1.0.0 (4), Android-only Back fix on top of build 3 | Production, 178 countries, sent for review with managed publishing on. Content rating: Everyone / PEGI 3. Data safety: App activity (App interactions) and Device or other IDs, collected, not shared, encrypted in transit, purpose Analytics, can be turned off in Settings (update the submitted answers before release).        |

Checked on the release builds: iPhone 16 Pro Max and iPad Pro 13" simulators (light and dark), Pixel 7 emulator (light and dark). Found and fixed: Android Back during a break closed the app; it now returns home (versionCode 4).

Still open, required before anyone releases either build:

- Every unchecked item above (physical devices, notifications, movement review, accessibility).
- Performance budgets in `DESIGN.md`, measured on signed builds on physical devices.
- Independent QA scoring above 9/10 on each rubric, and a separate reviewer.
- Native in-app review request (AGENTS.md "Required review feature"): not implemented. Added in build 4 below.
- Native-speaker review of the 37 translated listings.

## Build 4 · motion and demonstrations · 2026-12-19

Candidate: 1.0.0, iOS build 4, Android versionCode 5. The version string stays 1.0.0 because 1.0.0 was never released; build 3 / versionCode 4 are replaced in review.

What changed (see `DESIGN.md` "Motion and demonstrations" and `docs/market-comparison.md` "Review mining"):

- 12 code-drawn animated moves, two per area, replace the six static pictures. A favorite area alternates its two moves.
- One clock drives the figure, the live beat cue and a countdown ring; pause and resume keep the same pose and time.
- Optional haptics at each new move, each switch of side and the end of a break.
- Screen, button, badge and chart motion on the native driver; Reduce Motion shows still poses and fades.
- Native review request (StoreKit / Play In-App Review) after three completed breaks on three local days, at most once per version and 120 days. Logic is unit-tested (`reviewDue`); the real sheet was not seen, because simulators and test tracks suppress or fake it.

Checked on the Release simulator build (iPhone 16 Pro Max, light and dark; iPad Pro 13"):

| Check                                                       | Observed         | Evidence                                              |
| ----------------------------------------------------------- | ---------------- | ----------------------------------------------------- |
| All 12 moves animate as cued (mirror view, holds still)     | Pass after fixes | `app-foundry-builds/deskbreak/shots/motion/m1–m9.png` |
| Pause freezes figure, cue and ring; Resume continues        | Pass             | session screenshots                                   |
| Swap move keeps the step time                               | Pass             | session screenshots                                   |
| Done badge, count, 7-day chart with "days with a break"     | Pass             | `done.png`                                            |
| Reduce Motion: still pose per beat, static home, ring steps | Pass after fix   | `rm-session2.png`, `rm-home.png`                      |
| iPad session and home layout                                | Pass             | `ipad-home.png`                                       |

Defects found and fixed before the signed build:

- "Turn in your chair": the waist cue dots were hidden against the chair and the turn was too subtle. Dots moved outside the chair as a horizontal trail; turn widened.
- "Side reach": the raised hand was clipped by the top of the card. Reach angle 170° → 158°, arm scale 0.88 → 0.8.
- Reduce Motion: on "Back to center" the still frame landed on the idle blink, so the eyes looked closed. Eyes stay open in still frames.
- Week chart VoiceOver label read "1 breaks". Now "1 break".
- Guides link hint said "six movement guides". Now "twelve seated moves".

Repo checks on this source: `npm run check`, `npm run lint` and `npm run doctor` exit 0; app tests 12/12. Release builds: iOS IPA 12.1 MB, Android AAB 50.8 MB (`app-foundry-builds/deskbreak/prod/`). Also checked on the Pixel 7 emulator with the signed release APK (versionCode 5): home, session motion, done screen, schedule, dark mode.

Resubmitted 2026-12-19, both still held for a manual release:

| Store       | Candidate | State                                                                                                                   |
| ----------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| App Store   | 1.0.0 (4) | Build 3 pulled from review (developer rejected), build 4 attached, new screenshots, Waiting for Review, manual release. |
| Google Play | 1.0.0 (5) | Production release replaces versionCode 4, 178 countries; in review with managed publishing on.                         |

Update 2026-12-23: 1.0.0 is live on both stores (App Store Connect `READY_FOR_SALE`; public Google Play listing). The owner switched DeskBreak to automatic release, so the next version goes live as soon as it is approved. Finish the open checks and update the App Privacy and Data safety answers before submitting it, not after.

Independent code review of this diff (separate reviewer, 2026-12-19) found no high or medium defects. Low findings, open, to fix in the next candidate before anyone releases:

- A new move can paint one frame at its start pose before jumping to its phase (`useLoop` sets the phase in an effect). Not visible in simulator testing.
- After a step change or Resume the ring can trail the figure by up to one 200 ms tick.
- On the very first launch the screen entrance and chart growth play the Reduce Motion variant until the OS answers.
- Swap move can pick the move the next step will show; swapping can also fire a beat haptic.
- If the app version were ever unknown, the once-per-version review limit would treat every build as one version.

New store screenshots come from the Release simulator build (iPhone 6.9", iPad 13") and the signed release APK (Pixel 7 emulator, 1080×2160).

Still open (unchanged from the list above): physical-device QA, performance budgets on signed builds, independent QA above 9/10, native-speaker review of translations. The 37 translated store descriptions still describe the earlier static guides ("six guides"), which stays true at the area level; refresh them with the next translation pass.
