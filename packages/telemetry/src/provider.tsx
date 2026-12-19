import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { consentAllows } from './consent.ts';
import { getNativeRuntime } from './native.ts';
import { inertRuntime, type TelemetryRuntime } from './runtime.ts';
import type { ConsentState, Property } from './types.ts';

const RuntimeContext = createContext<TelemetryRuntime>(inertRuntime);

/**
 * Mount once near the root, for example in `app/_layout.tsx`. With no build-time configuration it
 * does nothing at all. With configuration it is on by default (owner decision, 2026-12-19) and
 * stops as soon as the person turns the Settings switch off. `events` lists the app's own coarse
 * event names; anything else is dropped. Pass a module-level constant so the list stays stable.
 */
export function TelemetryProvider({
  children,
  events,
}: {
  children: ReactNode;
  events?: readonly string[];
}) {
  const runtime = useMemo(() => getNativeRuntime(events), [events]);
  useEffect(() => {
    if (!runtime.available) return undefined;
    runtime.setActive(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') runtime.setActive(true);
      else if (state === 'background') runtime.setActive(false);
    });
    return () => {
      subscription.remove();
    };
  }, [runtime]);
  return <RuntimeContext.Provider value={runtime}>{children}</RuntimeContext.Provider>;
}

export interface TelemetryConsent {
  /** False when this build has no telemetry configuration. Render no telemetry UI then. */
  available: boolean;
  consent: ConsentState;
  /** True while sharing is on: configured, and the person has not turned the switch off. */
  granted: boolean;
  setGranted: (granted: boolean) => void;
}

/** The shared consent hook. */
export function useTelemetryConsent(): TelemetryConsent {
  const runtime = useContext(RuntimeContext);
  const consent = useSyncExternalStore(runtime.subscribe, runtime.getConsent, runtime.getConsent);
  const setGranted = useCallback((granted: boolean) => runtime.setConsent(granted), [runtime]);
  return {
    available: runtime.available,
    consent,
    granted: runtime.available && consentAllows(consent),
    setGranted,
  };
}

/** Returns a stable `track(name, props)`. Safe to call anywhere; it is a no-op while sharing is off. */
export function useTrack(): (name: string, props?: Record<string, Property>) => void {
  const runtime = useContext(RuntimeContext);
  return useCallback((name, props) => runtime.track(name, props), [runtime]);
}
