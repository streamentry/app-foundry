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
- [ ] PRIV-02 Verify the app's actual network, storage, backup, deletion, and SDK behavior matches its privacy disclosures. Confirm the only telemetry is the anonymous usage statistics from `@foundry/telemetry` and that no third-party analytics SDK is present.
- [ ] PRIV-03 Inspect the candidate's logs, build configuration, assets, exports, screenshots, and other evidence for credentials and identifiable user data.
- [ ] PRIV-04 Review how input, files, links, and stored values are validated at trust boundaries. Confirm malformed input fails safely and cannot silently overwrite user data.
- [ ] PRIV-05 Review dependency and configuration risks that affect the candidate. Verify shipping builds contain only the intended entitlements, permissions, endpoints, and debug settings.
- [ ] PRIV-06 Review claims, consent, cancellation, and destructive actions. Confirm the app explains limits and avoids misleading health, financial, legal, safety, or notification promises.
- [ ] PRIV-07 (If sign-in, network sync, or sensitive sharing is offered) Verify account and record isolation, session expiry, logout, revocation, and deliberate sharing or deletion in the test environment.
- [ ] PRIV-08 On a signed build with the telemetry configuration, verify the Settings switch "Share anonymous usage statistics" is present and on by default after a clean install, with no prompt. A build without the configuration sends nothing and shows no switch.
- [ ] PRIV-09 Turn the switch off and verify no further requests go to the telemetry endpoint, including after force-quit and relaunch, and that the choice survives relaunch and update. Turn it on again and verify sending resumes with a new install ID.
- [ ] PRIV-10 Inspect real telemetry payloads after entering varied data. Verify they hold only the allowlisted events and property keys, with no record text, names, amounts, dates typed by a person, search text, file names, hardware or advertising IDs, location, or contacts.
- [ ] PRIV-11 Verify the App Store privacy label (Data Not Linked to You: Usage Data and Identifiers, no tracking), Play Data safety answers, `NSPrivacyCollectedDataTypes`, the privacy page, store text in every locale, and in-app text all match the canonical wording in `docs/TELEMETRY.md`.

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

## Boltrun cases

This app's own risks. Every case is open: nothing here has been run on a device, a simulator or an emulator.

- [ ] BR-01 The main task, timed: a 12-piece armchair in a 27 inch repeat, measured from a real chair, entered on a phone. Record minutes, wrong keys and corrections. Target: under 2 minutes to a length.
- [ ] BR-02 An upholsterer lays out the same job by hand or by chart. Record both lengths, and whether they would order ours.
- [ ] BR-03 Cut the sheet of BR-01 out of paper or cheap cloth at the table. Every piece is found from the sheet without a question, and nothing overlaps.
- [ ] BR-04 Tape pad: 24 1/2, 9/16, 3 3/4 plus a sixteenth, 62.5 cm. Take back removes the fraction first. The first key replaces the old length. Two thumbs, as fast as possible: no key is lost.
- [ ] BR-05 Pattern: a cloth with a real repeat; the drawn repeat lines and motif rings match the cloth on the table, straight and half drop.
- [ ] BR-06 Left edge to a motif: with a motif off the middle of the roll, a centered seat is cut and the motif is in its middle.
- [ ] BR-07 Matched set: two arm fronts cut from the sheet show the same part of the pattern.
- [ ] BR-08 A piece wider than the roll, one that cannot be centered, one that cannot start on a line when railroaded: each is named with its reason, and the page leads to a way out.
- [ ] BR-09 Up the roll and railroaded: both lengths side by side on the worksheet and on the roll; the hint names the shorter one; switching keeps everything else.
- [ ] BR-10 Roll: drag, glide, pinch at 30 and at 150 pieces, without dropped frames; the drawing sharpens after a pinch without a jump; it cannot be pushed out of the window. Slowest supported phone.
- [ ] BR-11 Roll: tap a piece while zoomed out and zoomed in; the reason is right; dragging across pieces picks none.
- [ ] BR-12 Roll on a 320 pt wide phone: names and numbers can be read after one pinch. If not, the stop condition of BRIEF.md applies.
- [ ] BR-13 VoiceOver and TalkBack: every piece on the roll reads number, name, size, place and reason; zoom buttons work; the list says the same; the main task can be done by ear.
- [ ] BR-14 Largest text size: pad, length lines, runs and job strips stack and nothing is cut off, including the large length with its fraction.
- [ ] BR-15 Right to left: pages mirror, the roll and the tapes do not.
- [ ] BR-16 Light and dark, every page: piece tints, repeat lines on cloth, welt patches, the tape edge.
- [ ] BR-17 Reduce Motion: no glide, no page slide.
- [ ] BR-18 Welt: 15 yards of 1 1/2 inch bias; compare the extra length with what a cutter would take. Straight strips lie on free cloth in the drawing.
- [ ] BR-19 PDF: opens and prints on Letter and A4; drawing on one page, table rows not split; a name with `<b>` and an accent reads as typed; a 150-piece job.
- [ ] BR-20 Text arrives whole in Messages, Mail and one Android app. The CSV opens in Numbers, Excel and Google Sheets; a piece called `=1+1` stays text.
- [ ] BR-21 Backup and restore on a second phone: jobs, cloth, prices, stages and settings are the same; the question names both sides; Cancel keeps everything.
- [ ] BR-22 Refused backups: another app's file, a cut-off file, one from a newer version. Each gives a reason and changes nothing.
- [ ] BR-23 A damaged job in the database: the others open, the Jobs page says so, Settings sends a copy and forgets it after a yes.
- [ ] BR-24 Full phone: a change that cannot be stored says so, and the page keeps showing the saved state.
- [ ] BR-25 Nudges are offered on the worksheet once a job is quoted, never at launch; the phone asks only after Yes, nudge me; No, thanks removes the offer for good.
- [ ] BR-26 Nudge rules with the clock moved: spacing, quiet hours, longer gaps when ignored, none from the 21st day, gone when the job is ordered, cut or deleted.
- [ ] BR-27 A tapped nudge opens its job, from a cold start too, and never closes a page somebody is typing on.
- [ ] BR-28 Settings: a switch for each kind and the hour; with notifications blocked by the phone the page says so. Screenshot of these controls: **missing, no build has been run**.
- [ ] BR-29 A person who works with cloth has read all 19 nudge lines aloud and finds that somebody wrote them.
- [ ] BR-30 iPhone: schedule a nudge, change the time zone; it still comes at the chosen hour. Android: note when it comes (known limit).
- [ ] BR-31 Leaving a changed editor asks first, by swipe, header and Android back; saving leaves without a question.
- [ ] BR-32 Ordered, then a piece added: the worksheet says by how much the job has grown.
- [ ] BR-33 Change a job from inches to centimeters and back: every length reads as before.
- [ ] BR-34 Keyboard: the button at the foot stays above it on iOS and Android, on the smallest phone and in landscape.
- [ ] BR-35 300 jobs on the Jobs page: the budgets in DESIGN.md hold on the slowest supported phone.
- [ ] BR-36 Review request: only on the Jobs page, after three jobs cut on three days, once per version.
- [ ] BR-37 The steps for App Review in `store.config.js`, word for word, on a fresh install.
- [ ] BR-39 A patterned sofa made of panels: a buyer is told clearly enough that the pattern does not run on across the seams.
- [ ] BR-40 A cloth where two pieces are turned alone: the arrow on the drawing, the list, the sheet and the PDF agree with the cloth on the table.
- [ ] BR-41 Double-tap every Save, Duplicate, New job and list row as fast as possible: one result, one page.
- [ ] BR-38 Beside Skeinlot, Crateback and the rivals of BRIEF.md, with names and colors hidden: a reviewer tells it apart by layout and behavior.
