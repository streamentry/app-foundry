# Anonymous usage statistics

Every Foundry app sends anonymous usage statistics through `packages/telemetry` (`@foundry/telemetry`) to our own service at `https://telemetry.runlumi.app`. It is **on by default** with an off switch in each app's Settings.

**Owner decision, 2026-12-19.** The owner asked: "setup telemetry for game-foundry, app-foundry, windows-foundry, mac-foundry, update the agents.md to mandatory auto setup telemetry for new app so that we can have analytics", and chose: on by default with an opt-out switch in Settings, wired into all existing and new apps, changes merged as PRs when green with the CI secrets set. This is the human authorization `AGENTS.md` requires. Full record: [ADR 0004](adrs/0004-default-on-usage-telemetry.md).

## When it does anything

1. The build carries a valid endpoint and ingestion key ([build configuration](#build-configuration)). Without them the module reads, writes and sends nothing, and the switch is hidden.
2. The person has not turned the switch off. On first launch it starts with no prompt. Only a stored "off" stops it; if the stored choice cannot be read, it counts as off.
3. Events are queued on the device and sent in the background in encrypted batches. The app never waits for them and works fully offline; unsent events wait for the next launch.

Turning the switch off clears the queue and the install ID, cancels any request in flight and stays off across launches. Turning it on again creates a new random install ID.

## What is sent

Every event has a random install ID, a random session ID and a random event ID (UUID v4, created on the device), a name, a UTC timestamp and a few properties.

| Kind         | Content                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Events       | `first_open`, `session_start`, `active_day` (UTC rollover while open), `session_end` (with `duration_seconds`), `telemetry_queue_loss`, plus coarse feature events an app registers                                                             |
| Properties   | Only these keys: `feature`, `source`, `result`, `reason`, `step`, `error_code`, `duration_seconds`, `duration_ms`, `dropped_count`. Values are booleans, numbers or identifier-shaped constants (letters, digits, `_ . -`, at most 64 characters) |
| App          | One app ID per app: the store identifier shared by iOS and Android, lowercased. `production` for release builds, `development` for dev builds. `ios` / `android`                                                                                 |
| Device class | App version and build, OS version number, `phone` or `tablet` (screen size), locale such as `en-US`, SDK version                                                                                                                                 |

The service derives a country from the request. It does not store IP addresses or user agents in its factory tables (telemetry repository, `docs/FACTORY.md`).

## What is never sent

User content of any kind: records, documents, notes, names, amounts, currencies, dates a person typed, search text or any free text. No hardware, advertising or vendor IDs; no location, contacts or permissions. A package test fails if those APIs appear. Callers pass constants (a feature name), never a value a person typed. No third-party analytics SDK is allowed in any app (`npm run telemetry:check`).

## Canonical wording

Use this wording, translated, wherever an app describes its data. Keep claims that stay true: no ads, no account, entries stay on the device, works offline, no third-party ad tracking.

- **Short claim:** Sends anonymous usage statistics (app opens, session length, feature counts) to our own server to count monthly active installs. Not linked to you, not used for tracking. Turn it off in Settings.
- **One line (footers, "Your data"):** Entries stay on this device. Anonymous usage statistics are on to count monthly active installs until you turn them off in Settings.
- **Settings switch:** "Share anonymous usage statistics" / "App opens, session length and feature counts. Never the content you enter." Translations for all 34 app languages ship in `packages/telemetry/src/strings.ts`.
- **App Review notes:** added by `scripts/apple-store-metadata.cjs` (`USAGE_STATISTICS`), which also refuses listings that still say "no network requests", "no analytics", "nothing leaves your device" or "Data Not Collected".

### App Store privacy answers (App Privacy)

- Data Used to Track You: **none**.
- Data Linked to You: **none**.
- Data Not Linked to You: **Usage Data → Product Interaction** (purpose: Analytics), **Identifiers → Device ID** (purpose: Analytics; a random install ID, not a hardware or advertising ID) and **Location → Coarse Location** (purpose: Analytics; the service stores the two-letter country it works out from the request's IP address, never the address itself).
- `app.json` `expo.ios.privacyManifests.NSPrivacyCollectedDataTypes` declares the same three types, not linked, no tracking (`npm run telemetry:wire` adds them).

### Google Play Data safety

- Data collected: **App activity → App interactions**; **Device or other IDs**; **Location → Approximate location** (the country, inferred from the IP address, which Google says must be disclosed). Purpose: Analytics.
- Shared with third parties: **no**. Encrypted in transit: **yes**.
- Collection can be turned off in Settings. Whether to answer "optional" or "required" is a Play Console choice for the owner: the switch exists, but collection starts on by default.
- Deletion: the operator can delete an install's data (`POST /v1/delete-install`); there is no in-app request flow.

## Build configuration

The package reads public build-time variables. They are inlined into the JavaScript bundle by Metro, so they must be set **when the bundle is built**, not at runtime.

| Release secret       | Format                                                                                       | Build variable                   |
| -------------------- | -------------------------------------------------------------------------------------------- | -------------------------------- |
| `TELEMETRY_ENDPOINT` | Base URL `https://telemetry.runlumi.app` (origin only; `/v1/ingest` is appended by the client) | `EXPO_PUBLIC_TELEMETRY_ENDPOINT` |
| `TELEMETRY_KEY`      | Ingestion key, 32 random bytes as **base64url without padding** (43 characters)               | `EXPO_PUBLIC_TELEMETRY_KEY`      |
| `TELEMETRY_KID`      | Key ID matching the service's `FACTORY_KEYS` entry, e.g. `v1` (optional, default `v1`)        | `EXPO_PUBLIC_TELEMETRY_KID`      |

`scripts/telemetry-env.mjs` maps and validates them without printing values (`--check`, `--github-env`, `--shell`). A full ingest URL, padded or standard base64 are normalised; a half-set or malformed secret fails.

Where the secrets go:

- **Local store builds** (`scripts/store/local-build.sh`, how Tini apps ship today): export `TELEMETRY_ENDPOINT`, `TELEMETRY_KEY`, `TELEMETRY_KID` in the shell, or put them in `key-backups/telemetry.env` (git-ignored). The script refuses to build without them unless `FOUNDRY_TELEMETRY=off`.
- **EAS cloud builds** (`eas build`): EAS does not read GitHub secrets. Create EAS environment variables in the `production` environment named `EXPO_PUBLIC_TELEMETRY_ENDPOINT`, `EXPO_PUBLIC_TELEMETRY_KEY` and `EXPO_PUBLIC_TELEMETRY_KID` (visibility "sensitive"), with the formats above. Do not add them to `preview` or `development`.
- **GitHub Actions**: repository secrets `TELEMETRY_ENDPOINT`, `TELEMETRY_KEY`, `TELEMETRY_KID`. CI validates them (`.github/workflows/ci.yml`, "Check telemetry build config"). No workflow builds store binaries yet; a future release workflow maps them with `node scripts/telemetry-env.mjs --github-env` before bundling.
- `EXPO_PUBLIC_TELEMETRY_ENV` is optional and defaults to `production` for release builds and `development` for dev builds. Leave it unset.

The same values may come from `extra.telemetry` (`endpoint`, `key`, `kid`, `environment`, `appId`) in app config; variables win. Never commit a real key. Only the ingestion key and key ID belong in an app, never `FACTORY_ADMIN_TOKEN` or `FACTORY_HASH_KEY`.

## Wiring an app

New apps are wired when they are created; `npm run telemetry:check` fails for any app that is not.

1. `npm run telemetry:wire -- apps/<app-id>` adds `@foundry/telemetry`, `expo-crypto`, `expo-sqlite` and `expo-constants` to `package.json` and the collected data types to the iOS privacy manifest. Run `npm install`, and make a new native build (`expo-crypto` is native).
2. Wrap the root (`app/_layout.tsx` or `App.tsx`) in `<TelemetryProvider>`. Pass `events={APP_EVENTS}` (a module constant) only for coarse feature events; unlisted names are dropped.
3. Put `<TelemetryConsentToggle p={palette} locale={appLocale} />` in Settings (it hides itself without configuration). Apps with their own controls use `useTelemetryConsent()`.
4. Optional: `const track = useTrack(); track('export_used', { feature: 'csv' });` with constant values only.
5. Update the app's privacy page, store text, in-app text and QA checklist with the [canonical wording](#canonical-wording).

Apps rendered by the shared Idea Lab engine (`packages/idea-engine`) get the provider and the switch ("Your data") from the engine.

## How it works

| File                                        | Job                                                                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/client.ts`                             | Queue, batching (25 events, 16 KiB), retry with jitter and `Retry-After`, opt-out. Port of the service's reference client with injected storage, crypto, clock and timers |
| `src/cipher.ts`                             | AES-256-GCM through `@noble/ciphers`, because Hermes has no WebCrypto AES-GCM                                                                                             |
| `src/consent.ts`, `src/runtime.ts`          | Default-on consent, lifecycle and UTC-midnight timer, with no React Native imports                                                                                        |
| `src/native.ts`                             | Expo wiring: `expo-sqlite/kv-store` storage, `expo-crypto` randomness, build-time configuration, app ID from `expo-constants`                                             |
| `src/provider.tsx`, `src/ConsentToggle.tsx` | `TelemetryProvider`, `useTelemetryConsent`, `useTrack`, the Settings switch                                                                                               |
| `src/strings.ts`                            | The switch text in 34 languages                                                                                                                                           |

The queue holds at most 500 events and 256 KiB; events older than seven days are dropped before sending. Local storage is the app's own SQLite key-value store and is not encrypted. `@noble/ciphers` (MIT, no dependencies) is pinned at 2.4.0 and checked byte for byte against the service's cross-language vector.

## Service limits

At most 100 newly discovered app/environment pairs per day and 1000 in total; 20,000 events per app/environment per day; 100,000 accepted events per day across the service. One ID per app (not per platform) and `production` only for release builds keep the pair count to the number of released apps.

## Known gaps

- Not yet run on a physical iOS or Android device, and not yet sent to the live endpoint from an app build. Pilot one app on a device before relying on the numbers: automatic discovery in the dashboard, offline recovery, background and UTC rollover, switch off and queue bounds (telemetry repository, `sdk/NATIVE.md`).
- Background sends depend on the OS giving the app time after it leaves the foreground.
- The ingestion key is extractable from the app, so the service cannot prove an event came from a real install.
- No in-app data deletion request; the operator deletes by install ID.
- Tests: `npm test -w @foundry/telemetry` (Node with fakes, not Hermes) and `npm run telemetry:check`.
