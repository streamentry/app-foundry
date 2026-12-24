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

## Skeinlot cases

This app's own risks. Every case is open: nothing here has been run on a device, a simulator or an emulator.

- [ ] SK-01 The main task: with 40 yarns on the shelf, "can I make this 6-skein cardigan in one lot?" is answered within 3 touches from the project. Record touches and seconds.
- [ ] SK-02 One lot covers it: the smallest lot that is big enough is named; Hold draws the stitches under those skeins and the free number falls on Shelf and Yarn.
- [ ] SK-03 Short: 8.5 skeins from a lot of 7 says "Short 1.5", buy 2 of that lot or 9 from one new lot; Hold these puts the 7 by.
- [ ] SK-04 Mix lots asks first, then holds from several lots, smallest first; One dye lot only cannot be turned on again while lots are mixed, and the message says why.
- [ ] SK-05 A begun project: knit up all that is held, then the check stays with that lot; the lot cannot be deleted until the project is closed.
- [ ] SK-06 Lost label: such a lot can cover a need, is never named as a lot to buy, and two of them stay two lots.
- [ ] SK-07 Skein picker: touch the 4th for four, again for three; half and tenth buttons stop at zero and at the most there is; a typed 45 and a typed 3,5 work; "3.55" and "abc" block saving.
- [ ] SK-08 The strip is right for 0, 0.4, 1, 7.5 and 45 skeins, with part of a skein held, on a 320 pt wide screen.
- [ ] SK-09 Finish with held yarn asks where it went: Worked in takes it off the shelf, Put back frees it, Cancel changes nothing, also not the status. Drop names the held amount and frees it after a yes.
- [ ] SK-10 To buy: two projects that fit the same lot one by one; the newer one appears on the list. Bought it asks old or new lot when both were offered, opens that page with the skeins added, saves nothing until Save lot, and asks before it is left.
- [ ] SK-11 Shared list arrives whole as text in Messages, Mail and one Android app; the CSV opens in Numbers, Excel and Google Sheets.
- [ ] SK-12 Stash CSV: a yarn named `=1+1`, one with a line break before the formula, a place with a comma and quotes, dye lots 0912, 1E5 and 3-12; all stay text in Numbers, Excel and Google Sheets. Accents survive.
- [ ] SK-13 Backup and restore on a second phone: yarns, lots, holds, projects, notes and settings are the same. The question names both sides; Cancel keeps the old stash.
- [ ] SK-14 Refused backups: another app's file, a cut-off file, one with more held than there is, one from a newer version. Each gives a reason and changes nothing.
- [ ] SK-15 Unreadable stash: nothing is written before a way on is taken; Send it out works and is ticked; Go back names the yarns and projects it leads to and opens them; Begin empty asks first; Settings offers the damaged stash afterwards.
- [ ] SK-16 Full phone: a hold that cannot be stored says so and the page keeps showing the saved state.
- [ ] SK-17 Nudges are offered on the project page after the first hold and never at launch; the phone asks only after Nudge me; No thanks removes the offer for good.
- [ ] SK-18 Nudge rules with the clock moved: one pending at most, three days apart, none from 21:00 to 8:00, a fortnight after two ignored, none after four weeks away, cancelled when no longer true.
- [ ] SK-19 A tapped nudge opens To buy, the project or the yarn, from a cold start too, and never closes a page somebody is typing on.
- [ ] SK-20 Settings: a switch for each kind of nudge and the time of day; with notifications blocked in the phone settings the page says so. Screenshot of these controls: **missing, no build has been run**.
- [ ] SK-21 A person who knits has read all 18 nudge lines aloud and finds that somebody wrote them.
- [ ] SK-22 Leaving a changed form asks first, by swipe, header and Android back; saving leaves without a question; no page flashes "It is not here any more" on the way out.
- [ ] SK-23 Yards: 220 typed reads 220 again; switching to meters shows 201; opening and saving a yarn without touching the length does not change it.
- [ ] SK-24 Keyboard: the button at the foot of every form stays above the keyboard on iOS and Android, on the smallest phone and in landscape.
- [ ] SK-25 Largest text size: rows stack, nothing is cut off in the masthead, bands, chips or picker.
- [ ] SK-26 Light and dark theme, every page; cream and coal yarn stay visible in both.
- [ ] SK-27 Right to left: strips fill from the right, dab and number swap sides, arrows turn.
- [ ] SK-28 VoiceOver and TalkBack: the picker can be adjusted, a strip reads "4.5 skeins, 3 held", the masthead reads as three tabs, and the main task can be done by ear.
- [ ] SK-29 Reduce Motion: pages change without sliding.
- [ ] SK-30 Android back: from Projects and To buy to Shelf, from Shelf out of the app.
- [ ] SK-31 300 yarns, 900 lots and 100 projects: the budgets in DESIGN.md hold on the slowest supported phone.
- [ ] SK-32 Sample: loads onto an empty shelf only; causes no nudge and no review request; clearing it keeps own yarns, lots, projects and amounts, with the made-up yarn they belong to; a backup of it still counts as sample after a restore.
- [ ] SK-33 Review request: only on the front page, after three finished tasks on three days, once per version.
- [ ] SK-34 The steps for App Review in `store.config.js`, word for word, on a fresh install.
- [ ] SK-35 The app beside Crateback, Shelfdue, Furrowlot and Hatchpar with names and colors hidden: a reviewer can tell it apart by layout and behavior.
- [ ] SK-36 Switch: hold 5 of lot A for a need of 8, add lot B with 9; the page says lot B covers all of it, To buy is empty, Switch lot frees A and holds 8 of B. Not offered once yarn is used.
- [ ] SK-37 Lower an amount below what is held: the surplus is free again, the smallest hold first.
- [ ] SK-38 Choose a yarn that the project already has: its amount opens instead of a second entry.
- [ ] SK-39 Double-tap every Save, Hold, Use yarn, Let go and Delete as fast as possible: one result, one haptic, one page back.
- [ ] SK-40 Save that cannot be pressed: the missing name, the missing lot and a wrong amount are each explained at the field, and read out.
- [ ] SK-41 A place filter with only one place left can be cleared; long dye lots wrap; a shelf row reads its lots aloud.
- [ ] SK-42 iPhone: schedule a nudge, change the time zone; it still comes at the chosen hour. Android: note the hour it comes at (known limit).
- [ ] SK-43 Settings that cannot be read: the Shelf says so, no nudge is waiting, Keep these brings them back.
- [ ] SK-44 A leftover ball by weight: 39 g of a 100 g skein becomes 0.3; Duplicate yarn keeps name, length, weight and place, and leaves color, shade, note and lot open.
- [ ] SK-45 Keeping it safe: the day of the last backup is right after Make a backup and after Open a backup, and reads naturally in the phone's date style.
