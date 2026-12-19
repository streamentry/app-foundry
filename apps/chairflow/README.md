# ChairFlow · offline first-use build

Seated exercises · chair workout for seniors

A gentle, self-paced seated class with no floor transitions. Compare [Chair Yoga](https://apps.apple.com/us/app/id6763518688) and an illustrated handout. A seated class differs from a between-meetings reminder.

## Local development

Use Node 24 and install dependencies at the repository root. From this directory run `npm test`, `npm run typecheck` and `npm run bundle`. Use `npm run ios` or `npm run android` on a configured native development machine. [Browser build and checks](../../tools/wellness-web/README.md).

First use works without an account. Reminders are opt-in. Settings includes a JSON export and a confirmed history reset. The current session is separate from completed history. Device-local data can be lost when uninstalling. Share exports carefully.

Review [design](DESIGN.md) and [device checklist](QA-checklist.md) before release. This is a general wellness prototype. No clinical claims. Signed device tests, accessibility review, independent content review, supported languages and original store assets remain open.
