# Patchyard QA checklist

**State on 2026-12-24: nothing here is complete.** No signed build exists and no screen has been seen: the session that built the app was not allowed to use a simulator, emulator or phone. Every line is marked NOT CHECKED, and no rubric is scored. What was checked in code is in the table at the end and in `QA.md`.

Copied from `QA-checklist-master.md`. Add cases for the app's risks and features before implementation. Keep the rubric IDs and numbered master checks when updating the copy. Put new checks under their rubric with unused IDs such as `DATA-90`.

For every first release and update, make a fresh copy of the app checklist beside the release evidence JSON. Complete it against the exact signed candidates. In each rubric, record the expected and observed outcomes, device and OS, test data, and references to logs, captures, or measurements. Record issues and retests by check ID. Have a reviewer separate from the implementation pass verify the results and scores. See `docs/RELEASE.md` for the release procedure.

- Leave unfinished checks unchecked. Check a case only after it passes. For a case marked `(If ...)` that cannot apply, append ` [N/A: specific reason]` to its line and check it after the reviewer confirms the reason. Keep all rubrics in the scorecard.
- **Every rubric must score strictly above 9/10.** Enter a number from 0 to 10. A score such as `9.5` passes the numeric threshold and `9` fails. A high score in another rubric cannot compensate. A blank score, missing evidence, unfinished check, or known defect of any size blocks publication.
- Use **10** for excellent observed results throughout the supported scope with complete evidence. Use a score **above 9 and below 10** only when every applicable case passes and outcomes meet the declared targets, with the evidence explaining the judgment. Use **9 or below** when the result falls short, a defect remains, or evidence is incomplete. Recheck a fixed case and its affected flows on the new candidate before changing the score.

## Candidate and evidence

Fill these fields in the completed copy. Enter the app path, full commit SHA, and artifact references as plain text matching the release evidence JSON. Leave the artifact field blank for an unsupported OS.

- App path: apps/patchyard
- Candidate commit:
- iOS artifact:
- Android artifact:
- Review date:
- QA reviewer:
- Device matrix and test datasets: none yet. Planned devices and dataset are in `DESIGN.md`, Performance budgets
- Defect log and retest evidence: `QA.md`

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

- [ ] UX-01 A target user can find the primary action from a clean install, finish the task unaided, and explain the result. **NOT CHECKED**
- [ ] UX-02 Returning users can find, complete, and review the frequent tasks with realistic populated data. **NOT CHECKED**
- [ ] UX-03 Observed completion, time, errors, and comprehension meet the targets in `DESIGN.md` and demonstrate a useful improvement over the current alternative. **NOT CHECKED**
- [ ] UX-04 (If this is the first release or a major workflow redesign) Observe at least five target users performing the primary task without coaching. Record actual outcomes and retest changes that affect the findings. **NOT CHECKED**
- [ ] UX-05 First run, empty, loading, offline, success, and error states give a clear next action. Pending operations show progress and failures explain recovery. **NOT CHECKED**
- [ ] UX-06 Back, cancel, dismiss, undo, and confirmation behave predictably. A person can recover from an accidental action without losing unrelated work. **NOT CHECKED**
- [ ] UX-90 Plan a two-fabric throw quilt of triangle blocks from the first launch. Target: under 60 seconds and at most 12 touches. **NOT CHECKED**
- [ ] UX-91 Leave a plan half cut, return the next day, and name the next cut within 5 seconds. **NOT CHECKED**

## DSN — Design and visual craft

- [ ] DSN-01 The rendered app follows its own `DESIGN.md`. The first screen and core flow are recognizable without the brand name or color palette. Review the four dimensions of difference against the closest sibling apps and competitors. **NOT CHECKED**
- [ ] DSN-02 Inspect real screens at intended size. Hierarchy, type, spacing, alignment, icon weight, and information density guide the task consistently. **NOT CHECKED**
- [ ] DSN-03 Light and dark themes preserve readable content and legible state differences. Verify normal, focused, pressed, selected, disabled, destructive, and error states where used. **NOT CHECKED**
- [ ] DSN-04 Content stays readable on the smallest supported display and across supported layouts. Check safe areas, keyboard overlap, clipped text, scrolling, and modal placement. **NOT CHECKED**
- [ ] DSN-05 Motion and feedback have a clear purpose. Verify transitions, gesture interruption, and the reduced motion alternative. **NOT CHECKED**
- [ ] DSN-06 Original or licensed icons, launch art, and images have recorded sources. Inspect crops, compression, unintended text or artifacts, and fit in the running app, including art made with Codex ImageGen. **NOT CHECKED**
- [ ] DSN-07 Capture the actual build and fix visual and copy defects, including inconsistent spacing, typos, truncated labels, and unfinished states. **NOT CHECKED**
- [ ] DSN-08 Every screen follows [icons and concise controls](../../docs/design/ICONS-AND-CONTROLS.md): each action carries a platform symbol from `@foundry/icons`, button labels have one to three words, one action dominates each view, and a non-text visual anchor sits above the fold. `npm run ui:copy` passes. **NOT CHECKED**
- [ ] DSN-90 Quilt, block and strip drawings are free of gaps, seams and misplaced triangles for all seven starting blocks, every turn, 1 to 4 cells per side, with sashing and border, on 2x and 3x screens. **NOT CHECKED**
- [ ] DSN-91 Launch screen: right image and ground color in light and dark, no flash before the first screen. **NOT CHECKED**

## A11Y — Accessibility and language

- [ ] A11Y-01 Complete the main task with VoiceOver and TalkBack on the supported platforms. Labels, roles, values, errors, and state changes are understandable in context. **NOT CHECKED**
- [ ] A11Y-02 Reading order, focus visibility, focus movement, and focus return work through screen changes, dialogs, and validation failures. **NOT CHECKED**
- [ ] A11Y-03 Controls meet the app's touch target requirements of at least 44pt on iOS and 48dp on Android. Check crowded controls and any required gesture alternatives. **NOT CHECKED**
- [ ] A11Y-04 Verify rendered text and essential graphics against the contrast requirements in both themes. Status and meaning have a cue beyond color, sound, or motion. **NOT CHECKED**
- [ ] A11Y-05 Large system text, reduced motion, and system accessibility settings preserve access to every core action and result. **NOT CHECKED**
- [ ] A11Y-06 Test each shipping locale for missing strings, long text, pluralization, formats, and keyboard behavior. Test right-to-left layout wherever supported. **NOT CHECKED**
- [ ] A11Y-07 (If the app supports keyboard, pointer, or switch navigation) Complete the key workflows with the supported input methods and verify focus and activation. **NOT CHECKED**
- [ ] A11Y-90 The steppers work as adjustable controls, each cell of the block says its unit and fabrics, and the next cut is announced after a tick. **NOT CHECKED**
- [ ] A11Y-91 In a right-to-left language the layout mirrors and the drawings do not. **NOT CHECKED**

## FUNC — Function and reliability

- [ ] FUNC-01 Exercise each shipping feature with normal, empty, boundary, and invalid inputs. Check numerical, date, and unit results against known examples and the app's domain rules. **NOT CHECKED**
- [ ] FUNC-02 Exercise first launch, returning launch, edit, cancel, deletion and confirmation wherever offered, and all expected error paths using known starting data. **NOT CHECKED**
- [ ] FUNC-03 Try repeated taps, rapid edits, backgrounding, interruption, force quit, and relaunch. Verify results and prevent duplicate work or stale success messages. **NOT CHECKED**
- [ ] FUNC-04 Exercise airplane mode, denied or revoked permissions, and recovery when connectivity or permission returns. The supported offline task still works. **NOT CHECKED**
- [ ] FUNC-05 (If the app uses dates, reminders, or schedules) Exercise boundary dates, locale/calendar formatting, timezone changes, daylight saving, and schedule edits and cancellation where supported. **NOT CHECKED**
- [ ] FUNC-06 Exercise minimum, typical, and demanding amounts of data. Check empty, single-record, and populated behavior. Record crashes, hangs, and unhandled errors as defects. **NOT CHECKED**
- [ ] FUNC-07 Test every fixed defect with its reproduction steps and run the adjacent regression flows. Verify the result after relaunch when the fix affects persisted state. **NOT CHECKED**
- [ ] FUNC-90 Cut and sew one block of each unit in inches and in centimeters from the list. Every unit measures the size shown. **NOT CHECKED**
- [ ] FUNC-91 A quick double tap on Cut ticks one line. Holding a stepper repeats and stops at its limit. **NOT CHECKED**
- [ ] FUNC-92 Change a plan that is partly cut: the number of lost ticks is announced before saving and matches the list. **NOT CHECKED**

## NAT — Native and device behavior

- [ ] NAT-01 Install the exact signed candidate on representative physical devices for each shipping OS, including the slow end of support. Record device models, versions, build numbers, and supported layouts covered. **NOT CHECKED**
- [ ] NAT-02 Verify clean install and launch. For updates, upgrade from the current shipping version with populated data and check the same task and settings after upgrade. **NOT CHECKED**
- [ ] NAT-03 Check native back, back gesture, modal dismissal, system pickers, share sheets, keyboard, and permission dialogs wherever used on each OS. **NOT CHECKED**
- [ ] NAT-04 Check foreground, background, system dismissal, and restart with a task in progress. Verify supported rotations, tablets, and window sizes. **NOT CHECKED**
- [ ] NAT-05 (If the app has notifications, widgets, shortcuts, or deep links) Exercise the actual native entry points, disabled permissions, invalid or stale input, and the expected destination. **NOT CHECKED**
- [ ] NAT-06 (If the app uses device capabilities or external services) Verify the supported hardware and OS variants and repeat the critical path after a denied permission, lost capability, or service interruption. **NOT CHECKED**
- [ ] NAT-90 Leaving the editor with changes asks first, with the header button, the back swipe and Android back. **NOT CHECKED**
- [ ] NAT-91 A reminder opens its plan from the background, from a closed app and over an unfinished edit without losing it. **NOT CHECKED**

## DATA — Data integrity and recovery

- [ ] DATA-01 Verify where the app stores state and which data should persist. Use known values to check each applicable write path and inspect the results after relaunch. Check for unintended writes in stateless flows. **NOT CHECKED**
- [ ] DATA-02 (If the app changes stored data or schema) Verify upgrade and migration with valid, older, and partial data. Preserve records and saved terms after interrupted or repeated migration. **NOT CHECKED**
- [ ] DATA-03 (If the app imports or restores data) Round trip the full supported collection and reject malformed, duplicate, unrelated, or incompatible data before any replacement. Check links, foreign keys, and transaction recovery where relevant. **NOT CHECKED**
- [ ] DATA-04 (If the app exports or shares records) Open the actual files on each supported platform. Verify encoding, units, dates, data selection, and safe spreadsheet handling where applicable. **NOT CHECKED**
- [ ] DATA-05 (If users can delete or overwrite records) Verify confirmation, cancellation, scope of the change, and recovery where offered. Confirm unrelated data and settings survive. **NOT CHECKED**
- [ ] DATA-06 Check resource and write failures relevant to the app, including low storage or interruption during a save. Preserve the last valid state and communicate the failure clearly. **NOT CHECKED**
- [ ] DATA-07 (If the app makes domain-sensitive calculations) Verify precision, units, rounding, boundary values, and the app's documented business invariants against independent expected values. **NOT CHECKED**
- [ ] DATA-90 Restore a backup next to changed plans: nothing is replaced. Restore it again: nothing is added. **NOT CHECKED**
- [ ] DATA-91 With a damaged saved plan on the phone, the others open, the count is shown and the damaged data stays. **NOT CHECKED**

## PERF — Performance and resources

- [ ] PERF-01 On each supported platform, measure cold start to usable p90 and input to first visible response p95 with the signed build. Follow the sampling protocol and limits in `docs/RELEASE.md` and `DESIGN.md`. **NOT CHECKED**
- [ ] PERF-02 Measure missed frame deadlines during representative scroll, animation, or gesture scenarios. Verify large datasets remain responsive and inspect worst cases on slower hardware. **NOT CHECKED**
- [ ] PERF-03 Record peak memory with typical and demanding data. Repeat core flows and confirm memory stabilizes and background/foreground transitions recover correctly. **NOT CHECKED**
- [ ] PERF-04 Measure the release download or documented equivalent and explain size changes. Verify fonts, images, dependencies, and startup work fit the app's budgets. **NOT CHECKED**
- [ ] PERF-05 (If this is an update) Compare the same scenarios with the prior release on identical hardware. Investigate and fix regressions in task latency, memory, frames, and size. **NOT CHECKED**
- [ ] PERF-06 (If the app performs background work, media processing, or network transfers) Exercise realistic duration and failure conditions. Check that work stops appropriately and does not cause excessive battery, CPU, or network use. **NOT CHECKED**
- [ ] PERF-90 Hold the block size stepper on a quilt with the most drawn blocks. Feedback stays within the budget. **NOT CHECKED**

## PRIV — Privacy, security, and trust

- [ ] PRIV-01 Review each permission and data flow against the declared user purpose. Request permissions at point of need and handle denial or revocation clearly. **NOT CHECKED**
- [ ] PRIV-02 Verify the app's actual network, storage, backup, deletion, and SDK behavior matches its privacy disclosures. Confirm the only telemetry is the anonymous usage statistics from `@foundry/telemetry` and that no third-party analytics SDK is present. **NOT CHECKED**
- [ ] PRIV-03 Inspect the candidate's logs, build configuration, assets, exports, screenshots, and other evidence for credentials and identifiable user data. **NOT CHECKED**
- [ ] PRIV-04 Review how input, files, links, and stored values are validated at trust boundaries. Confirm malformed input fails safely and cannot silently overwrite user data. **NOT CHECKED**
- [ ] PRIV-05 Review dependency and configuration risks that affect the candidate. Verify shipping builds contain only the intended entitlements, permissions, endpoints, and debug settings. **NOT CHECKED**
- [ ] PRIV-06 Review claims, consent, cancellation, and destructive actions. Confirm the app explains limits and avoids misleading health, financial, legal, safety, or notification promises. **NOT CHECKED**
- [ ] PRIV-07 (If sign-in, network sync, or sensitive sharing is offered) Verify account and record isolation, session expiry, logout, revocation, and deliberate sharing or deletion in the test environment. **NOT CHECKED**
- [ ] PRIV-08 On a signed build with the telemetry configuration, verify the Settings switch "Share anonymous usage statistics" is present and on by default after a clean install, with no prompt. A build without the configuration sends nothing and shows no switch. **NOT CHECKED**
- [ ] PRIV-09 Turn the switch off and verify no further requests go to the telemetry endpoint, including after force-quit and relaunch, and that the choice survives relaunch and update. Turn it on again and verify sending resumes with a new install ID. **NOT CHECKED**
- [ ] PRIV-10 Inspect real telemetry payloads after entering varied data. Verify they hold only the allowlisted events and property keys, with no record text, names, amounts, dates typed by a person, search text, file names, hardware or advertising IDs, location, or contacts. **NOT CHECKED**
- [ ] PRIV-11 Verify the App Store privacy label (Data Not Linked to You: Usage Data and Identifiers, no tracking), Play Data safety answers, `NSPrivacyCollectedDataTypes`, the privacy page, store text in every locale, and in-app text all match the canonical wording in `docs/TELEMETRY.md`. **NOT CHECKED**
- [ ] PRIV-90 Reminder text on the lock screen shows only what the privacy page lists. **NOT CHECKED**
- [ ] PRIV-91 Permission is asked only after "Remind me" or a Settings switch, never at launch. Turned off in the system settings, nothing is scheduled. **NOT CHECKED**

## STORE — Store and monetization

- [ ] STORE-01 Confirm app IDs, version and build numbers, signing, distribution profile, ownership, and selected artifacts for each store. **NOT CHECKED**
- [ ] STORE-02 Open each listing preview and review name, description, translations, age rating, availability, support contact, privacy link, and disclosures against the candidate and current store rules. **NOT CHECKED**
- [ ] STORE-03 Verify icons, screenshots, and previews show the actual app and supported features on the correct devices. Review originality, rights, legibility, and assets at their delivered size. **NOT CHECKED**
- [ ] STORE-04 Run the reviewer setup path including demo instructions or sample data where needed. Verify the reviewer can reach and evaluate the primary feature. **NOT CHECKED**
- [ ] STORE-05 Verify pricing and purchase behavior match the approved monetization model. A free launch without approved billing has no purchase SDK, paywall, limits tied to payment, or subscription claims. **NOT CHECKED**
- [ ] STORE-06 (If billing is approved) Test purchase, pending, cancellation, unavailable products, restore, expiry, and reinstall in the store test environment. Check disclosures and data access when entitlement changes. **NOT CHECKED**
- [ ] STORE-07 Verify store notes, supported devices and locales, and contact or recovery paths are current and that any unpublished prototype functions are absent from claims. **NOT CHECKED**

## REL — Verification and release

- [ ] REL-01 Record the clean source revision and exact signed artifacts. Ensure every QA result and approval refers to those builds. **NOT CHECKED**
- [ ] REL-02 Attach passing type, domain, lint, dependency compatibility, relevant formatting, and supported platform bundle checks for the candidate. Review warnings and investigate failures. **NOT CHECKED**
- [ ] REL-03 Review app-specific test cases, supported configurations, and conditional checks. Verify reasons for each inapplicable item and keep raw evidence for each rubric. **NOT CHECKED**
- [ ] REL-04 Independently inspect evidence for the primary flow, difficult paths, performance, accessibility, and store truthfulness. Verify that there are zero open defects, including cosmetic and copy defects. **NOT CHECKED**
- [ ] REL-05 Verify the rollout and incident response plan, who owns support, and how to pause, recover, or issue a fix without invalidating user data. **NOT CHECKED**
- [ ] REL-06 Have the reviewer sign off on each score with the evidence in the scorecard. Confirm the publication approval covers the exact artifacts. **NOT CHECKED**

## App-specific evidence and notes

Code-level results only. They complete no check, because every check needs the signed candidate.

Record one row per observed result or link to a report that lists the check IDs and devices. Record each defect, fix, and retest on its actual build.

| Check ID         | Scenario and device                                                                     | Expected outcome                       | Observed outcome                                           | Evidence                                    |
| ---------------- | --------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------- | ------------------------------------------- |
| FUNC-01, DATA-07 | Cutting maths against hand-worked examples; Node, no device                             | Same numbers as the published formulas | As expected                                                | `tests/cuts`, `strips`, `layout`, `cutlist` |
| DATA-01, DATA-06 | Saving with failed writes, unreadable storage and damaged plans; Node with a fake store | Old data kept, nothing false shown     | As expected in the core module                             | `tests/shelf`                               |
| DATA-03          | Backup round trip, 9 kinds of bad file, repeated restore; Node                          | Refused whole; nothing replaced        | As expected in the core module                             | `tests/backup`                              |
| FUNC-05          | Reminder caps, spacing, quiet hours, back-off, cancellation, lines; Node, one time zone | As in `DESIGN.md`                      | As expected in the core module. Daylight saving not tested | `tests/nudges`                              |
| A11Y-04          | Contrast of authored text pairs; Node                                                   | At least 4.5:1 in both themes          | As expected. Rendered contrast not seen                    | `tests/palette`                             |
| DSN-91           | Launch screen files from `expo prebuild`; read, not run                                 | Image and both colors in place         | As expected in the generated files                         | `QA.md`                                     |
