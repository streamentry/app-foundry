# EyeRest · offline first-use build

MOB-125 · eye break reminder offline

Long sessions on a bright screen. Start a work clock, look beyond the screen and return without watching the countdown. Compare an OS timer and [Eye Care](https://apps.apple.com/us/search?term=eye%20care%2020%2020%2020). A timer never measures actual gaze.

## Local development

Use Node 24 and install dependencies at the repository root. From this directory run `npm test`, `npm run typecheck` and `npm run bundle`. Use `npm run ios` or `npm run android` on a configured native development machine. [Browser build and checks](../../tools/wellness-web/README.md).

First use works without an account. Reminders are opt-in. Settings includes a JSON export and a confirmed history reset. The current session is separate from completed history. Device-local data can be lost when uninstalling. Share exports carefully.

Review [design](DESIGN.md) and [device checklist](QA-checklist.md) before release. This is a general wellness prototype. No clinical claims. Signed device tests, accessibility review, independent content review, supported languages and original store assets remain open.
