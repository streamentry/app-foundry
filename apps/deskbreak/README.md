# DeskBreak · founder trial

An offline Expo app for a short seated break between meetings. Choose 30, 60 or 180 seconds and a starting area. Rotate advances to a different first movement after each completion. Sessions pause when the app becomes inactive. Early exits do not count. A force-quit discards only the unfinished session.

From the workspace root after npm ci, run `npm start -w @foundry/deskbreak` and open a compatible Expo development environment. Run `npm test -w @foundry/deskbreak` and `npm run typecheck -w @foundry/deskbreak`. No account or credentials are used by the app. The browser trial uses the same React controls and timer with a foreground-only reminder adapter.

## First workday

Try one seated break before enabling notifications. Save your weekday window and interval. The first reminder is one interval after opening hours, with optional noon–1 PM quiet time. A completed break suppresses reminders for one interval. Pausing for a meeting skips scheduled slots until the selected time. It does not move the whole day. The home screen shows the next eligible slot.

The mobile app schedules up to 48 one-time local reminders over the next 21 days and refreshes on foreground, save and completion. It stops if left unopened when these run out. Notification delivery depends on OS permission, focus settings, battery management and system scheduling. Reopen after time-zone changes. There is no meeting detection. No background service, remote push or calendar access. Sounds are off. Taps during guided sessions are optional.

## Boundaries

English-only prototype for adults. No therapeutic, diagnostic or prevention claims. The animated focus marks are orientation aids. The timer is an opportunity to move gently or rest, never a prescription to hold a position for 30 seconds. Use a stable non-rolling chair. Skip any uncomfortable movement. Stop for pain or dizziness. Seek professional guidance if unsure about suitability.

Content references reviewed 2026-12-18 include [NHS seated movements](https://www.nhs.uk/live-well/exercise/sitting-exercises/) and [Mayo Clinic workplace wrist and forearm guide](https://www.mayoclinic.org/healthy-lifestyle/adult-health/multimedia/forearm-stretches/vid-20084698). The short cues are original and have not received clinical review.

Local non-encrypted preferences and up to 500 completion timestamps use Expo SQLite, or browser local storage in the preview. Device backups may include app data. Native CSV text sharing is initiated explicitly. No third-party ad tracking, payments or review requests in this trial. Anonymous usage statistics (app opens, session length, feature counts) go to our own server to count monthly active installs, are on by default and can be turned off in Settings; a build without telemetry configuration sends nothing. Before store submission, validate devices, notification delivery, visual accessibility, signed builds, localization, support pages, brand availability, native review policy, data restoration and full release checklist.
