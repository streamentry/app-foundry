import type { ConsentState, SyncStorage } from './types.ts';

export const CONSENT_KEY = 'foundry.telemetry.consent.v1';

/** Only the exact stored words count. Anything else, including a read failure, is "unset" (off). */
export function readConsent(storage: SyncStorage): ConsentState {
  try {
    const value = storage.get(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : 'unset';
  } catch {
    return 'unset';
  }
}

export interface ConsentController {
  get(): ConsentState;
  /** Persists the choice. If it cannot be saved the state does not change. */
  set(granted: boolean): void;
  subscribe(listener: () => void): () => void;
}

export function createConsentController(storage: SyncStorage): ConsentController {
  let state = readConsent(storage);
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(granted) {
      const next: ConsentState = granted ? 'granted' : 'denied';
      if (next === state) return;
      try {
        storage.set(CONSENT_KEY, next);
      } catch {
        return;
      }
      state = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
