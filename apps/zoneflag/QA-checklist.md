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

## Zoneflag cases

This app's own risks. All open: no build has run on a device, a simulator or an emulator.

- [ ] ZF-01 The main task: six stations, about 25 heads, radios off, from a fresh install in under 15 minutes. Record minutes, taps and misses.
- [ ] ZF-02 First head flagged within 90 seconds of the first start, unaided.
- [ ] ZF-03 Ten fast taps give ten flags and ten ticks; Undo ten times takes back exactly those.
- [ ] ZF-04 A tap lands where the finger was, at zoom 1, 3 and 6, on the smallest phone and on a tablet. The foot of the flag marks it.
- [ ] ZF-05 Pinch and pan stay with the fingers and leave no flag behind; the picture cannot be lost off the edge.
- [ ] ZF-06 Turn the phone, split the screen on a tablet: every flag is still on the same thing in the photo.
- [ ] ZF-07 Hold a flag, carry it to the edge and beyond; it stops at the edge. A call that comes in while carrying puts it back or down, never away.
- [ ] ZF-08 Second walk: old flags are hollow on every view, a tap fills them, Done names the views of those that are left; Mark sets "not popping up", and never over a known problem.
- [ ] ZF-09 Leave a walk half way, by the cross, Android back and force quit: the flags stay, the station does not count as walked.
- [ ] ZF-10 Two heads 20 cm apart in the photo can both be flagged after zooming in.
- [ ] ZF-11 Camera: ask, refuse, refuse for good (the way to the phone settings works), allow. On Android also when the app is closed by the phone while the camera is open.
- [ ] ZF-12 Photo library: only the picked photo arrives, no permission question on either system; HEIC, a panorama and a sideways photo stand upright and undistorted.
- [ ] ZF-13 A stored picture holds no place or camera data: export a backup and look into the file.
- [ ] ZF-14 Find a real box with its card: two tapes, a second person who has not seen the spot. Record distance from the first dig.
- [ ] ZF-15 Lengths: 14 ft 3 1/2 in, 27 in, 4.35 and 4,35 m; "3.3" inches and "12" inches beside feet are refused with a reason. Switch the system and back: the same words again.
- [ ] ZF-16 Three lengths that cannot meet are named and cannot be saved.
- [ ] ZF-17 Door chart printed on Letter and A4 from iOS and from Android, with 1, 6 and 24 stations: one page, readable at arm's length, nothing cut off.
- [ ] ZF-18 Picture PDF, upright and across, with 40 flags: flags stand where they stand on the screen.
- [ ] ZF-19 Both CSV files in Numbers, Excel and Google Sheets: a view named `=1+1` stays text, accents are right.
- [ ] ZF-20 Backup with 8 pictures opens as a ZIP on a computer; restored on a second phone it is the same yard with the same pictures. Record seconds and peak memory.
- [ ] ZF-21 Refused backups: cut short, another app's, repacked by a computer, from a newer version. Each says why and changes nothing.
- [ ] ZF-22 Full phone: a tap, a picture, a backup and a restore each say so; the yard is as before after a restart.
- [ ] ZF-23 Damaged data: the page says so, Send it out works, Start new keeps the old data and its pictures.
- [ ] ZF-24 Nudges: offered after the first finished walk and not before; the phone asks only after Nudge me; No thanks is final until Settings.
- [ ] ZF-25 Nudge rules with the clock moved: hour, three days apart, one a day, a season date after 60 days without a visit, silence after 21 days for the rest.
- [ ] ZF-26 A tapped nudge opens the flag, the list, the station or the view, also from a cold start, and never pulls anybody off a walk or a form.
- [ ] ZF-27 Settings show a switch for each kind and the hour. Screenshot of these controls: **missing, no build has run**.
- [ ] ZF-28 Somebody other than the writer has read all 25 nudge lines aloud and finds that a person wrote them.
- [ ] ZF-29 Review request: on the yard only, after three finished tasks on three days; not over the page after a walk.
- [ ] ZF-30 VoiceOver and TalkBack: flags are read as sentences, Roll call leads to each of them, a walk can be done with Add flag and the arrows, focus returns after a sheet.
- [ ] ZF-31 Largest text: panel, keypad, card and forms can be used; nothing is cut off; the walk still shows a useful piece of the picture.
- [ ] ZF-32 Right to left: panels and rows mirror, the photo and its flags do not.
- [ ] ZF-33 Reduce Motion: flags appear in place, pages do not slide.
- [ ] ZF-34 Color blindness filters: stations are told apart by number and shape in sun and in dark theme.
- [ ] ZF-35 300 flags, 150 of them in one view: the budgets in DESIGN.md hold on the slowest supported phone.
- [ ] ZF-36 The review steps in `store.config.js`, word for word, on a fresh install.
- [ ] ZF-37 Keyboard: every field and the foot button can be reached with the keyboard open, on the smallest phone, on both systems.
- [ ] ZF-38 Beside Hireshot, Acrefolio, Crateback and Skeinlot with names and colors hidden: a reviewer can tell it apart.
- [ ] ZF-39 Beside YardPro on an iPhone, radios off: the same six-station yard. If it is as fast there, stop (BRIEF.md).
- [ ] ZF-40 Save tapped twice as fast as possible on every form: one entry.
