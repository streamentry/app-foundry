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

## Crateback cases

Added for this app's own risks. All are open: none has been run on a device, a simulator or an emulator.

- [ ] CB-01 Door slip speed. The claim: 8 touches or fewer when up to six crates move in total, or when the drop repeats the last delivery and up to five crates come back. Confirm the touches on a small phone and record the seconds against the 15-second target, also for 2 out and 2 back on two types (10 touches).
- [ ] CB-02 Taps: ten quick taps on Out count ten; ten quick taps in the minus corner at zero count nothing; minus stops at 0; a long press opens the pad and does not also add one; the pad takes 0 to 9,999 and no more.
- [ ] CB-03 Live line: each type shows held and will hold, and matches the customer page after booking.
- [ ] CB-04 Over-return: 5 back from a customer who holds 3 asks first and names the type and both counts; Check count keeps the slip; Book anyway books it and the round shows the negative count.
- [ ] CB-05 Backdated stop: pick a day last week; the age, the docket order and last month's statement follow. A day after today cannot be picked.
- [ ] CB-06 Undo straight after booking and Void from the docket: the count goes back, the line stays struck through with the word Voided, and Void asks first.
- [ ] CB-07 Lost: hidden until its chip is tapped; lost crates leave the customer and join Lost in the Yard.
- [ ] CB-08 Oldest crate: deliver 10, then 5 a week later, take back 10; the age jumps to the second delivery.
- [ ] CB-09 Round order: longest wait first, then the rest by name; Holding and Waiting show the right customers; the limit in Settings moves the chips at once.
- [ ] CB-10 Statement: this month, last month and all time match a hand count; the closing count is called the end, not now; no note appears in the shared text; the text arrives whole in Messages, Mail and one Android app.
- [ ] CB-11 CSV: a customer named `=1+1` and a note with a comma, a quote and a line break open as text in Numbers, Excel and Google Sheets; accents survive; voided stops are marked.
- [ ] CB-12 Backup round trip: back up, restore on a second phone; customers, types, stops, voided stops, notes and settings are the same.
- [ ] CB-13 Restore refusals: another app's file, a cut-off file, a newer version, a damaged stop, two customers with one name. Each says why and changes nothing. The confirmation names what is replaced on this phone and what comes in.
- [ ] CB-14 Unreadable storage: the app says so and writes nothing; Try again works; Save a copy hands over the rows; Start empty keeps the old rows, and Settings then offers Save damaged copy. With a book from a newer version Start empty is not offered. Damaged settings alone open the book with the usual settings and say so.
- [ ] CB-15 Storage full: a stop that cannot be written says Not saved and the slip keeps its counts.
- [ ] CB-16 Reminder question: asked after the first booked stop; the phone's own question follows only Tell me; Not now schedules nothing, on Android 12 and older as well; force-quit while the question is up and book another stop: it is asked again.
- [ ] CB-17 Reminder rules on a phone with the clock moved: at most one pending, three days apart, none before 08:00 or after 20:00, cancelled when the crates come back, right counts on the day it fires, none after three quiet weeks.
- [ ] CB-18 Reminder settings: a tile for each kind and the time of day. Screenshot of the Settings controls: **to be added, no build has been run**.
- [ ] CB-19 A person has read every reminder line aloud and finds that it sounds written, not generated.
- [ ] CB-20 Retire a customer who still holds crates: stays on the round, Out takes no more, Back works; an Out count already on the slip can be taken down; gone from the round once square; Bring back works from Settings. With every customer retired, the round says so.
- [ ] CB-21 Retire a crate type that is still out: Out is closed, Back works, and it leaves the slip once nothing is held.
- [ ] CB-22 Leave a half-counted slip and come back: the counts are still there. Book from a second slip of the same customer: the first one is empty too, so nothing is booked twice. After a restore no slip is left.
- [ ] CB-23 Past midnight with the app open: a half-counted slip keeps its counts and shows yesterday's date; a new slip says Today.
- [ ] CB-24 Currency change: figures stay, decimals follow the currency, nothing is converted, and the message says so.
- [ ] CB-25 500 customers and 20,000 lines: the Round opens and scrolls within the budgets in DESIGN.md, and booking a stop answers within 100 ms.
- [ ] CB-26 Light theme, every screen.
- [ ] CB-27 Dark theme, every screen.
- [ ] CB-28 Small phone (375 by 667) and landscape: Book stop, the pad and its Set count button stay reachable.
- [ ] CB-29 Largest text size: nothing is clipped on the slip, the stubs, the bottom strip or the pad; counts shrink instead of cutting off.
- [ ] CB-30 Right-to-left layout: margins and the minus swap sides, the pad keeps its digit order, and the arrow between held and will hold points along the reading direction.
- [ ] CB-31 VoiceOver and TalkBack: a stop can be booked by ear; Out announces for example "Milk crate, out, 3" and how to add one; the pad can be opened without a timed press.
- [ ] CB-32 Reduce Motion on: screens and the pad change without sliding.
- [ ] CB-33 Review request: never at a door; at most once, on the Round, after three booked stops on three days.
- [ ] CB-34 The App Review steps in `store.config.js` on a fresh install, word for word.
- [ ] CB-35 Same as last: fills Out with the last delivery that was not voided and leaves Back, Lost, the note and the day alone; not offered for a retired customer or a first delivery.
- [ ] CB-36 Share slip, from the booked bar and from the docket: business, customer, day, counts and what is held after that stop; no note.
- [ ] CB-37 Android keyboard: every form field, and the note at the end of the door slip, stays visible while typing.
- [ ] CB-38 Exported copies: gone from the cache when the iOS sheet closes; on Android gone after the next export, a restore or a new start, and the receiving app still gets the whole file.
- [ ] CB-39 Yard with a customer who is over: out matches the total on the round, and the crates over are named separately.
- [ ] CB-40 Retire a crate type with an unsaved name: the dialog says that the change is saved too, and it is.
