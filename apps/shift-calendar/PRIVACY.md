# Shift Calendar · Privacy and data behavior (pre-release)

**Status:** Internal data-behavior reference. A factual public notice is live at <https://runlumi.app/apps/privacy/>. It is not legal clearance for every target market or a completed store submission review.

Before using it as final store policy, confirm the production SDK inventory, store disclosures, intended markets, and applicable privacy obligations with the responsible legal/business owner. Public privacy and support contact: `app@cjs.vn`.

## Data stored

- Calendar entries: start date, shift type, optional work hours, and an optional 160-character personal note.
- Reminder preference.
- Records are stored in the app's on-device SQLite database; no login, advertising SDK, tracking, third-party analytics or personal account is configured, and the records are never uploaded.

## Anonymous usage statistics

- The app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to you, not used for tracking. Turn it off in Settings.
- It is on by default. Each event carries a random install ID, a random session ID, the app version, OS version, device class (phone or tablet) and locale. It never carries shifts, notes, hours or any other content you enter, and no hardware, advertising, location or contact data.
- Turning the switch off clears the queue and the install ID. A build without telemetry configuration sends and stores nothing.
- App Store privacy label: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none. Google Play Data safety: App activity: App interactions; Device or other IDs. Collected, not shared, encrypted in transit, purpose Analytics. Can be turned off in Settings. See docs/TELEMETRY.md.

## Optional notifications

- Tapping Enable Reminders requests operating-system notification permission.
- The app schedules local reminders one hour before upcoming shifts in the next 30 days, limited to 32 pending notifications.
- Notifications contain shift kind, date and start time, never personal notes. No push token is collected or sent to a backend.
- Best-effort delivery only. Users can revoke permission in system settings or turn reminders off in the app.

## Sharing and deletion

- CSV export is initiated by the user and handed to the platform share sheet. Third-party storage or sharing is chosen by the user.
- Delete All Shifts is confirmation-gated and removes roster records on-device; exported files outside the app are not deleted.
- Uninstalling deletes app-local records unless the OS preserves them in a device backup. Do not promise absolute device-wide erasure.

## Security boundaries

No app-managed account or encrypted field storage is included. Device encryption and OS access controls apply. Do not store secrets or sensitive medical notes in a shift note. Any future cloud sync requires an explicit privacy and security design review.
