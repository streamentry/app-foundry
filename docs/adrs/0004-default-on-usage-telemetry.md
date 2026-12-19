# 0004 — Anonymous usage telemetry in every app, on by default (2026-12-19)

**Status:** Accepted. Human authorization recorded below. Supersedes the "no in-app analytics" rule in `AGENTS.md` ("Monetization", "Security and architecture") and the "off by default" preview in the first version of [docs/TELEMETRY.md](../TELEMETRY.md).

## Owner decision

On 2026-12-19 the owner asked: "setup telemetry for game-foundry, app-foundry, windows-foundry, mac-foundry, update the agents.md to mandatory auto setup telemetry for new app so that we can have analytics". Asked to choose, the owner picked:

- Telemetry **on by default**, with an off switch in each app's Settings.
- Wire it into **all existing apps and every new app**.
- Changes land as PRs, merged when green, with the CI secrets set.

This is the explicit human authorization the `AGENTS.md` authority boundary requires before enabling telemetry.

## Context

Store analytics (App Store Connect, Play Console) report installs and crashes but not whether people come back to the core task. The portfolio plan needs repeat use per app to decide what to improve, merge or retire. The team runs its own telemetry service (`telemetry.runlumi.app`, factory mode, D1 storage, encrypted ingestion, no IP or user agent stored).

## Decision

1. Every app under `apps/` and `apps/ideas/` depends on `@foundry/telemetry`, mounts `TelemetryProvider` at the root and shows the "Share anonymous usage statistics" switch in Settings. `npm run telemetry:check` fails otherwise.
2. In a build with configuration (endpoint, ingestion key, key id) it starts on first launch with no prompt. Turning the switch off wipes the queue and install ID, cancels sends in flight and stays off across launches. A build without configuration reads, writes and sends nothing.
3. Only lifecycle events (`first_open`, `session_start`, `active_day`, `session_end`, `telemetry_queue_loss`) and coarse, allowlisted feature events with constant property values leave the device. Never content, text, names, amounts, hardware or advertising IDs.
4. One app ID per app across platforms (the shared iOS bundle ID / Android package), environment `production` only for release builds. No third-party analytics SDKs.
5. Privacy pages, store listings, App Store privacy answers, Play Data safety and in-app text say what is sent, in every shipped language.

## Consequences

- Claims such as "no analytics", "no network requests", "nothing leaves your device" and App Store "Data Not Collected" are no longer true and were rewritten. "No ads", "no account", "no upload of your entries" and "works offline" stay true.
- `expo-crypto` is a native module: every app needs a new native build before telemetry works on device.
- App Store label: Data Not Linked to You — Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You — none. Play Data safety: App activity (App interactions) and Device or other IDs, collected, not shared, encrypted in transit.
- The service caps new app/environment pairs at 100 a day and 1000 in total, and events at 20,000 per app/environment/day.

## Alternatives

- Opt-in with a first-run prompt: rejected by the owner; too few people opt in to measure repeat use.
- Third-party analytics SDK: rejected; sends data to another company and adds tracking risk and store disclosures.

## Revisit

If store review rejects default-on collection, if a law in a shipped market requires opt-in for this data, if the service cost per active install exceeds its value, or if the data does not change any product decision within six months.
