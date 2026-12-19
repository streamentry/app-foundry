// Browser editions send nothing: they have no telemetry configuration and no server (README).
// The native apps import @foundry/telemetry; this stub keeps the same API with telemetry unavailable,
// so the switch renders nothing and no Expo native module is bundled.
import { Fragment, type ReactNode, createElement } from 'react';

export function TelemetryProvider({ children }: { children: ReactNode }) {
  return createElement(Fragment, null, children);
}

export function TelemetryConsentToggle(): null {
  return null;
}

export function useTelemetryConsent() {
  return { available: false, consent: 'unset' as const, granted: false, setGranted: () => {} };
}

export function useTrack() {
  return () => {};
}
