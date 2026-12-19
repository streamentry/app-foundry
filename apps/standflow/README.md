# StandFlow · offline first-use build

Standing desk timer · sit stand reminder

Desk owners alternate positions. Acknowledge each actual change instead of trusting automatic alternation. Compare [Stand Up!](https://apps.apple.com/us/app/id828244687) and recurring alarms.

## Local development

Use Node 24 and install dependencies at the repository root. From this directory run `npm test`, `npm run typecheck` and `npm run bundle`. Use `npm run ios` or `npm run android` on a configured native development machine. [Browser build and checks](../../tools/wellness-web/README.md).

First use works without an account. Reminders are opt-in. Settings includes a JSON export and a confirmed history reset. The current session is separate from completed history. Device-local data can be lost when uninstalling. Share exports carefully.

Review [design](DESIGN.md) and [device checklist](QA-checklist.md) before release. This is a general wellness prototype. No clinical claims. Signed device tests, accessibility review, independent content review, supported languages and original store assets remain open.
