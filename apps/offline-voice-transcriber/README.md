# Offline Voice Transcriber — engineering preview

Price: **US$19.99 one-time paid download** on iOS and Android, not a subscription. Mac counterpart: [VoiceLocal](https://github.com/RunLumi/mac-foundry/tree/main/Apps/VoiceLocal), proposed US$29.99 paid download. All model upgrades are included; no account or per-transcription charge. Audio and transcripts stay on device. Configured builds send anonymous first-party usage statistics to count monthly active users; turn them off in Settings. Builds without telemetry configuration send no statistics.

Primary buyer: students, interviewers, independent professionals and privacy-conscious users with recordings they have permission to process. Promise: record or import a WAV file and export editable text or original timed SRT without connectivity. No medical/legal compliance claim. Current preview supports PCM16 WAV mono/stereo (8–48 kHz) and foreground microphone WAV recording, up to 20 minutes; compressed audio/video import, background/resume, native share extensions, localization, accessibility review, original branding and store metadata remain release blockers.

## Build

From repository root, regenerate lockfile with npm install (not npm ci until lock updated), then:
```sh
npm run models:prepare -w @foundry/offline-voice-transcriber
npm run test -w @foundry/offline-voice-transcriber
npm run typecheck -w @foundry/offline-voice-transcriber
npm run ios -w @foundry/offline-voice-transcriber
npm run android -w @foundry/offline-voice-transcriber
```
Requires native Expo build, not Expo Go. Model assets are generated at build time, not stored in Git; both tiny and base must be embedded in the signed artifact. RN 0.88 compatibility of whisper.rn 0.7.4 is unverified. Native build must pass before merge. Run npm run check/lint/doctor and regenerate lockfile on the build machine.

## Model and privacy contract

Tiny and base are bundled and validated at build and use; auto policy is deliberately conservative until measured. Small and Turbo use immutable upstream revision URLs and pinned SHA-256; user explicitly initiates a weight-only HTTPS download; temporary download is removed on failure/cancel, verified before use and selected only after success. A cache eviction returns to a bundled model. Thresholds are *estimates*, not tested performance guarantees. Downloaded models can be removed. Audio source and inference never go to the model host. Imported originals are never modified. Temporary input and generated exports are local cache files; explicitly share only after review. Working text is in memory; export to retain it. First-party usage statistics contain app opens and session length, never audio or transcript content; the Settings switch turns them off. OS backup and sharing behavior need exact-build review. Whisper and whisper.rn MIT: include upstream notices in release artifacts.

The full release checklist is in QA-checklist.md. See QA.md for open evidence. Test English and Vietnamese, quiet/noisy audio, weak/strong devices, airplane-mode fresh installation, model switch/cancel/hash mismatch, storage pressure, permissions, source cleanup, errors and silence/hallucination. Measure peak memory, real-time factor, battery, thermal and WER against a labeled corpus. Target <=1x RTF on reference device and no memory termination. Do not claim these goals achieved before testing.

Commercial validation: 10–20 qualified demo interviews, at least 3 paid commitments before release, then monitor organic conversion and refunds. Price and store configuration need human approval. No paid acquisition or submission authorized.
