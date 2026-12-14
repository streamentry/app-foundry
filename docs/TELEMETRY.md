# Opt-in usage telemetry (preview)

`packages/telemetry` (`@foundry/telemetry`) can send a small set of usage counts to our self-hosted factory telemetry service. It is **off by default**. No app enables it yet, and enabling it for a shipped app needs explicit human authorization (see `AGENTS.md`, authority boundary).

This page describes what the code does today. Other docs that say "no telemetry" or "no network" stay true for any build without configuration and any person who has not turned the setting on. They stop being true for a build that carries configuration; see [what to update before enabling](#before-enabling-it-for-an-app).

## When it does anything

All three must be true, in this order:

1. The build carries a valid endpoint and ingestion key (build-time configuration below). Without them the module reads and writes nothing and sends nothing.
2. The person turned the setting on. Consent is read from local storage before the client is created. Anything other than the stored word `granted` is off.
3. The app is in the foreground or just left it. Events are queued on the device and sent in the background; the app never waits for them.

Turning the setting off clears the queue and the install ID, cancels any request in flight and stops sending. Turning it on again creates a new random install ID.

## What is sent

Every event has a random install ID, a random session ID and a random event ID (all UUID v4, created on the device), a name, a UTC timestamp and a few properties.

| Kind         | Content                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Events       | `first_open`, `session_start`, `active_day` (UTC rollover while open), `session_end` (with `duration_seconds`), `telemetry_queue_loss`, plus the names an app registers                                                                       |
| Properties   | Only these keys: `feature`, `source`, `result`, `reason`, `step`, `error_code`, `duration_seconds`, `duration_ms`, `dropped_count`. Values are booleans, numbers or identifier-shaped words (letters, digits, `_ . -`, at most 64 characters) |
| App          | Store identifier in lowercase (iOS bundle ID or Android package), `production` / `development` / `staging`, `ios` / `android`                                                                                                                 |
| Device class | App version and build, OS version number, `phone` or `tablet` (screen size), locale such as `en-US`, SDK version                                                                                                                              |

The service also derives a country from the request location. It does not store IP addresses or user agents in its factory tables (see the service's `docs/FACTORY.md`).

## What is never sent

User content of any kind: records, documents, notes, names, amounts, currencies, dates a person typed, search text or any free text. Money and transaction properties are not on the allowlist. No hardware, advertising or vendor IDs are read, and the module has no permission, location or contacts access. A test fails the build if those APIs appear in the module.

Callers must pass constants such as a feature name. A property value that was typed by a person would pass the shape check, so never forward one.

## Build-time configuration

Set these when building. They are public by design: they end up inside the app binary, and the key is the shared ingestion key, not the operator token.

| Variable                         | Meaning                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `EXPO_PUBLIC_TELEMETRY_ENDPOINT` | `https://telemetry.runlumi.app`. HTTPS origin only, no path or credentials   |
| `EXPO_PUBLIC_TELEMETRY_KEY`      | Ingestion key, 32 bytes as base64url                                         |
| `EXPO_PUBLIC_TELEMETRY_KID`      | Key ID. Defaults to `v1`                                                     |
| `EXPO_PUBLIC_TELEMETRY_ENV`      | Optional. Defaults to `development` in dev builds and `production` otherwise |

The same values may come from `extra.telemetry` (`endpoint`, `key`, `kid`, `environment`, `appId`) in the app config. Variables win. `appId` overrides the store identifier on purpose, to group platforms.

Never commit a real key. Supply it from the build environment. Only the ingestion key and key ID belong in an app, never `FACTORY_ADMIN_TOKEN` or `FACTORY_HASH_KEY`.

## Using it in an app

The shared Idea Lab renderer (`packages/idea-engine`, every `apps/ideas/*` prototype and `apps/idea-lab`) already mounts the provider and shows the setting in "Your data". The setting appears only when the build has configuration.

Other apps adopt it in four steps:

1. Add `"@foundry/telemetry": "0.1.0"` and `"expo-crypto": "~58.0.9"` to the app's `package.json`, run `npm install`, and rebuild the native app (`expo-crypto` is a native module).
2. Wrap the root layout: `<TelemetryProvider events={['export_used']}>...</TelemetryProvider>`. List every custom event name here; unlisted names are dropped.
3. Mount `<TelemetryConsentToggle p={palette} />` in Settings. It renders nothing without configuration. Use `useTelemetryConsent()` for a custom control.
4. Report a feature with `const track = useTrack(); track('export_used', { feature: 'csv' });`. It does nothing unless consent is on.

## How it works

| File                                        | Job                                                                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/client.ts`                             | Queue, batching (25 events, 16 KiB), retry with jitter and `Retry-After`, opt-out. Port of the service's reference client with injected storage, crypto, clock and timers |
| `src/cipher.ts`                             | AES-256-GCM through `@noble/ciphers`, because Hermes has no WebCrypto AES-GCM                                                                                             |
| `src/runtime.ts`                            | Consent, lifecycle and UTC-midnight timer, with no React Native imports                                                                                                   |
| `src/native.ts`                             | Expo wiring: `expo-sqlite/kv-store` storage, `expo-crypto` randomness, build-time configuration, app ID from `expo-constants`                                             |
| `src/provider.tsx`, `src/ConsentToggle.tsx` | `TelemetryProvider`, `useTelemetryConsent`, `useTrack`, the setting                                                                                                       |

The queue holds at most 500 events and 256 KiB, and events older than seven days are dropped before sending. Local storage is the app's own SQLite key-value store and is not encrypted.

`@noble/ciphers` (MIT, no dependencies) is pinned at 2.4.0, the newest release past the repository's package age window. Tests check it byte for byte against the service's cross-language vector and decrypt its output with OpenSSL.

## Before enabling it for an app

- Get explicit human authorization. Enable it per app, with its own build configuration.
- Update the privacy policy page, the store listing draft, the App Store privacy answers (`docs/PUBLISH-IOS.md` section 4.2 says "Data Not Collected" only for apps with no network calls), the Play data safety form and `NSPrivacyCollectedDataTypes` in `app.json`. `scripts/check-store-apps.mjs` and the in-app "stays on this device" strings may need a deliberate change.
- Reword claims such as "no analytics", "no network requests" and "no telemetry" for that app.
- Pilot on a real device: automatic discovery in the dashboard, offline recovery, background and UTC rollover, opt-out and queue bounds. See `sdk/NATIVE.md` in the telemetry repository.

## Known gaps

- Not run on a physical iOS or Android device yet, and not sent to the live endpoint from an app build.
- Background sends depend on the OS giving the app time after it goes to the background. Events that cannot be sent stay queued until the next launch.
- The ingestion key is extractable from the app, so the service cannot prove an event came from a real install.
- No attestation, per-install token or server-side delete flow is wired in the app. Deleting an install needs the operator and the install ID.
- Tests: `npm test -w @foundry/telemetry`. They run on Node with fakes, not on Hermes.
