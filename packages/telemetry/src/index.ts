export { TelemetryConsentToggle, type TelemetrySwitchPalette } from './ConsentToggle.tsx';
export { SWITCH_TEXT, switchLocale, switchText, type SwitchLocale, type SwitchText } from './strings.ts';
export {
  TelemetryProvider,
  useTelemetryConsent,
  useTrack,
  type TelemetryConsent,
} from './provider.tsx';
export {
  createTelemetryRuntime,
  inertRuntime,
  type RuntimeDeps,
  type TelemetryRuntime,
} from './runtime.ts';
export { Telemetry, type TelemetryOptions } from './client.ts';
export { nobleCipher, sealEnvelope, wireAad } from './cipher.ts';
export {
  deriveAppId,
  pickConfigSource,
  resolveEnvironment,
  resolveTelemetryConfig,
} from './config.ts';
export {
  CONSENT_KEY,
  consentAllows,
  createConsentController,
  readConsent,
  type ConsentController,
} from './consent.ts';
export { LIFECYCLE_EVENTS, PROPERTY_KEYS } from './allowlist.ts';
export type {
  Cipher,
  ConsentState,
  Property,
  RandomSource,
  Scheduler,
  SyncStorage,
  TelemetryConfig,
  TelemetryEnvironment,
  TelemetryPlatform,
} from './types.ts';
