import { normalizeAppId } from './allowlist.ts';
import { Telemetry } from './client.ts';
import { resolveTelemetryConfig } from './config.ts';
import { consentAllows, createConsentController } from './consent.ts';
import type {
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

const DAY = 86_400_000;

export interface RuntimeDeps {
  /** Build-time configuration. Null or invalid means telemetry does nothing at all. */
  config: TelemetryConfig | null | undefined;
  app: string | null;
  platform: TelemetryPlatform;
  environment: TelemetryEnvironment;
  metadata: { version?: string; os?: string; device?: string; locale?: string; build?: string };
  events?: readonly string[];
  storage: SyncStorage;
  cipher: Cipher;
  random: RandomSource;
  fetch?: typeof fetch;
  now?: () => number;
  scheduler?: Scheduler;
}

export interface TelemetryRuntime {
  /** False when the build carries no valid configuration. Show no telemetry UI then. */
  readonly available: boolean;
  getConsent(): ConsentState;
  subscribe(listener: () => void): () => void;
  /** Stores the choice and applies it. Turning off always stops collection and clears the queue. */
  setConsent(granted: boolean): void;
  /** Feed app foreground (true) and background (false) from AppState. */
  setActive(active: boolean): void;
  track(name: string, props?: Record<string, Property>): void;
  dispose(): void;
}

/** Does nothing, touches nothing. Used when a build carries no valid configuration. */
export const inertRuntime: TelemetryRuntime = {
  available: false,
  getConsent: () => 'unset',
  subscribe: () => () => {},
  setConsent: () => {},
  setActive: () => {},
  track: () => {},
  dispose: () => {},
};

/**
 * Ties consent, the client and the app lifecycle together without any React Native imports,
 * so the whole policy is unit tested. Consent is read before the client exists.
 *
 * Policy: default-on (owner decision, 2026-12-19). A configured build collects from first launch
 * until the person turns the Settings switch off. A stored "off" is honoured before anything is
 * written or sent, and survives relaunches.
 */
export function createTelemetryRuntime(deps: RuntimeDeps): TelemetryRuntime {
  const config = resolveTelemetryConfig(deps.config ?? undefined);
  const app = normalizeAppId(deps.app);
  if (config === null || app === null) return inertRuntime;

  const now = deps.now ?? Date.now;
  const scheduler: Scheduler = deps.scheduler ?? {
    set: (run, ms) => setTimeout(run, ms),
    clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  };
  const consent = createConsentController(deps.storage);
  const client = new Telemetry({
    ...deps.metadata,
    endpoint: config.endpoint,
    key: config.key,
    kid: config.kid,
    app,
    platform: deps.platform,
    environment: deps.environment,
    events: deps.events,
    enabled: consentAllows(consent.get()),
    storage: deps.storage,
    cipher: deps.cipher,
    random: deps.random,
    fetch: deps.fetch,
    now: deps.now,
    scheduler: deps.scheduler,
  });

  let active = false;
  let heartbeat: unknown;

  const disarm = (): void => {
    if (heartbeat !== undefined) scheduler.clear(heartbeat);
    heartbeat = undefined;
  };
  const arm = (): void => {
    disarm();
    heartbeat = scheduler.set(
      () => {
        heartbeat = undefined;
        client.heartbeat();
        if (active && client.enabled) arm();
      },
      DAY - (now() % DAY) + 100,
    );
  };
  const begin = (): void => {
    client.foreground();
    if (client.enabled) arm();
  };

  return {
    available: true,
    getConsent: consent.get,
    subscribe: consent.subscribe,
    setConsent(granted) {
      consent.set(granted);
      if (!granted) {
        disarm();
        client.setEnabled(false);
      } else if (consentAllows(consent.get())) {
        client.setEnabled(true);
        if (active) begin();
      }
    },
    setActive(next) {
      active = next;
      if (!client.enabled) return;
      if (next) {
        begin();
      } else {
        disarm();
        client.background();
      }
    },
    track: (name, props) => client.track(name, props),
    dispose() {
      disarm();
      client.dispose();
    },
  };
}
