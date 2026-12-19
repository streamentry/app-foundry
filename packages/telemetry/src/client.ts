import {
  isAllowedEventName,
  normalizeAppId,
  sanitizeLocale,
  sanitizeMetadataValue,
  sanitizeProps,
} from './allowlist.ts';
import { sealEnvelope } from './cipher.ts';
import { resolveTelemetryConfig } from './config.ts';
import { base64urlDecode, utf8Encode, uuidV4 } from './encoding.ts';
import { boundQueue, parseQueue } from './queue.ts';
import type {
  Cipher,
  EventMetadata,
  Property,
  QueuedEvent,
  RandomSource,
  Scheduler,
  SyncStorage,
  TelemetryEnvironment,
  TelemetryPlatform,
} from './types.ts';

export interface TelemetryOptions {
  endpoint: string;
  key: string;
  kid?: string;
  app: string;
  platform: TelemetryPlatform;
  environment?: TelemetryEnvironment;
  version?: string;
  os?: string;
  device?: string;
  locale?: string;
  build?: string;
  /** App-specific event names beyond the built-in lifecycle names. Anything else is dropped. */
  events?: readonly string[];
  /** Must be exactly true to collect anything. Decide it from stored consent before constructing. */
  enabled?: boolean;
  storage: SyncStorage;
  cipher: Cipher;
  random: RandomSource;
  fetch?: typeof fetch;
  now?: () => number;
  scheduler?: Scheduler;
}

const DAY = 86_400_000;
const BATCH = 25;
const MAX_CLEARTEXT = 16_384;
const REQUEST_TIMEOUT_MS = 10_000;
const SDK_VERSION = 'foundry-rn-0.1.0';
const PERMANENT = new Set([400, 413, 415]);

const defaultScheduler: Scheduler = {
  set: (run, ms) => setTimeout(run, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

const utcDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const jitter = (maxMs: number): number => Math.random() * maxMs;

/**
 * Opt-in usage client for the factory telemetry service. Every method is best effort: nothing here
 * throws into app code, waits on the network or runs before consent. Port of the reference client in
 * the telemetry repository (sdk/typescript/index.ts) with injected crypto, storage, clock and timers.
 */
export class Telemetry {
  private readonly options: TelemetryOptions;
  private readonly appId: string | null;
  private readonly prefix: string;
  private readonly kid: string;
  private readonly endpoint: string;
  private readonly rawKey: Uint8Array;
  private readonly registered: ReadonlySet<string>;
  private readonly send: typeof fetch;
  private readonly now: () => number;
  private readonly scheduler: Scheduler;
  private readonly metadata: EventMetadata;
  private on = false;
  private queue: QueuedEvent[] = [];
  private install = '';
  private session = '';
  private activeDay = '';
  private startedAt = 0;
  private active = false;
  private pendingFirstOpen = false;
  private inFlight: Promise<void> | undefined;
  private retryAt = 0;
  private failures = 0;
  private permanent = 0;
  private losses = 0;
  private generation = 0;
  private controller: AbortController | undefined;
  private timer: unknown;
  private requestTimer: unknown;

  constructor(options: TelemetryOptions) {
    const o = options;
    this.options = o;
    this.appId = normalizeAppId(o.app);
    const config = resolveTelemetryConfig({ endpoint: o.endpoint, key: o.key, kid: o.kid });
    this.kid = config?.kid ?? 'v1';
    this.endpoint = config?.endpoint ?? '';
    this.rawKey = config ? base64urlDecode(config.key) : new Uint8Array(0);
    this.prefix = `telemetry:v1:${this.appId ?? ''}:${o.environment ?? 'production'}:`;
    this.registered = new Set(o.events ?? []);
    this.send = o.fetch ?? globalThis.fetch.bind(globalThis);
    this.now = o.now ?? Date.now;
    this.scheduler = o.scheduler ?? defaultScheduler;
    this.metadata = {
      version: sanitizeMetadataValue(o.version),
      os: sanitizeMetadataValue(o.os),
      device: sanitizeMetadataValue(o.device),
      locale: sanitizeLocale(o.locale),
      build: sanitizeMetadataValue(o.build),
      sdk_version: SDK_VERSION,
    };
    if (this.appId === null || config === null) return; // inert: invalid identity or configuration
    try {
      if (o.enabled === true) this.enableStorage();
      else this.wipe();
    } catch {
      this.on = false;
    }
  }

  get enabled(): boolean {
    return this.on;
  }

  private key(name: string): string {
    return this.prefix + name;
  }

  private wipe(): void {
    for (const name of ['queue', 'install', 'first_open'])
      this.options.storage.remove(this.key(name));
  }

  private enableStorage(): void {
    const storage = this.options.storage;
    this.queue = parseQueue(storage.get(this.key('queue')));
    this.install = storage.get(this.key('install')) ?? '';
    if (!this.install) {
      this.install = this.newId();
      storage.set(this.key('install'), this.install);
      storage.set(this.key('first_open'), '1');
    }
    this.pendingFirstOpen = storage.get(this.key('first_open')) === '1';
    this.on = true;
    this.persist();
  }

  private newId(): string {
    return uuidV4(this.options.random.bytes(16));
  }

  private persist(): void {
    const bounded = boundQueue(this.queue, this.now());
    this.queue = bounded.events;
    this.losses += bounded.dropped;
    this.options.storage.set(this.key('queue'), JSON.stringify(this.queue));
  }

  /** Call when the app comes to the foreground. Events are sent a few seconds later, in one batch. */
  foreground(): void {
    if (!this.on || this.active) return;
    try {
      this.active = true;
      this.startedAt = this.now();
      this.session = this.newId();
      this.activeDay = utcDay(this.startedAt);
      if (this.pendingFirstOpen) {
        this.pendingFirstOpen = false;
        this.options.storage.remove(this.key('first_open'));
        this.track('first_open');
      }
      this.track('session_start');
    } catch {
      /* best effort */
    }
  }

  /** Call from a timer at UTC midnight while the app stays open. */
  heartbeat(): void {
    if (!this.on || !this.active) return;
    const today = utcDay(this.now());
    if (today !== this.activeDay) {
      this.activeDay = today;
      this.track('active_day');
      void this.flush();
    }
  }

  /** Call when the app goes to the background. */
  background(): void {
    if (!this.on || !this.active) return;
    this.active = false;
    const seconds = Math.max(0, Math.round((this.now() - this.startedAt) / 1000));
    this.track('session_end', { duration_seconds: seconds });
    this.session = '';
    void this.flush();
  }

  /** Queues an event. Unregistered names and non-allowlisted properties are dropped. Never throws. */
  track(name: string, props?: Record<string, Property>): void {
    if (!this.on || !this.install || !isAllowedEventName(name, this.registered)) return;
    try {
      const event: QueuedEvent = {
        id: this.newId(),
        install_id: this.install,
        name,
        occurred_at: this.now(),
        props: sanitizeProps(props),
        metadata: this.cleanMetadata(),
      };
      if (this.session) event.session_id = this.session;
      this.queue.push(event);
      this.persist();
      this.schedule(3000);
    } catch {
      /* best effort */
    }
  }

  private cleanMetadata(): EventMetadata {
    const out: EventMetadata = {};
    for (const [k, v] of Object.entries(this.metadata))
      if (v !== undefined) (out as Record<string, string>)[k] = v;
    return out;
  }

  /** Turning off drops unsent events and the install id, and stops sending. Turning on rotates identity. */
  setEnabled(value: boolean): void {
    if (this.appId === null || this.endpoint === '') return;
    if (!value) {
      this.stop();
      this.on = false;
      this.queue = [];
      this.install = '';
      this.session = '';
      this.active = false;
      this.pendingFirstOpen = false;
      this.losses = 0;
      this.failures = 0;
      this.permanent = 0;
      this.retryAt = 0;
      try {
        this.wipe();
      } catch {
        /* nothing more to do; nothing is sent either way */
      }
      return;
    }
    if (this.on) return;
    try {
      this.enableStorage();
    } catch {
      this.on = false;
    }
  }

  /** Cancels timers and any request; keeps stored data. Use when the owner is torn down. */
  dispose(): void {
    this.stop();
    this.on = false;
  }

  private stop(): void {
    this.generation++;
    this.controller?.abort();
    this.controller = undefined;
    if (this.timer !== undefined) this.scheduler.clear(this.timer);
    if (this.requestTimer !== undefined) this.scheduler.clear(this.requestTimer);
    this.timer = undefined;
    this.requestTimer = undefined;
  }

  private schedule(ms: number): void {
    if (!this.on || this.timer !== undefined) return;
    try {
      const wait = Math.max(ms, this.retryAt - this.now()) + jitter(2000);
      this.timer = this.scheduler.set(() => {
        this.timer = undefined;
        void this.flush();
      }, wait);
    } catch {
      /* best effort */
    }
  }

  /** Sends one batch in the background. Resolves without throwing. */
  flush(): Promise<void> {
    if (!this.on || this.queue.length === 0) return Promise.resolve();
    if (this.inFlight) return this.inFlight;
    const wait = this.retryAt - this.now();
    if (wait > 0) {
      this.schedule(wait);
      return Promise.resolve();
    }
    const generation = this.generation;
    this.inFlight = this.flushOnce(generation)
      .catch(() => {
        if (!this.on || generation !== this.generation) return;
        this.failures++;
        this.retryAt =
          this.now() + Math.min(3_600_000, 1000 * 2 ** Math.min(this.failures, 12)) + jitter(1000);
      })
      .finally(() => {
        this.inFlight = undefined;
        if (this.on && this.queue.length > 0) this.schedule(1000);
      });
    return this.inFlight;
  }

  private clearText(events: QueuedEvent[]): Uint8Array {
    const o = this.options;
    const m = this.metadata;
    return utf8Encode(
      JSON.stringify({
        app: this.appId,
        environment: o.environment ?? 'production',
        platform: o.platform,
        version: m.version,
        os: m.os,
        device: m.device,
        locale: m.locale,
        events,
      }),
    );
  }

  private async flushOnce(generation: number): Promise<void> {
    this.persist();
    if (this.losses > 0 && this.active) {
      const count = this.losses;
      this.losses = 0;
      this.track('telemetry_queue_loss', { dropped_count: count });
    }
    const batch = this.queue.slice(0, BATCH);
    if (batch.length === 0) return;
    while (batch.length > 1 && this.clearText(batch).length > MAX_CLEARTEXT) batch.pop();
    const plaintext = this.clearText(batch);
    if (plaintext.length > MAX_CLEARTEXT) {
      this.queue.shift();
      this.losses++;
      this.persist();
      return;
    }
    const envelope = sealEnvelope(this.options.cipher, {
      key: this.rawKey,
      kid: this.kid,
      nonce: this.options.random.bytes(12),
      plaintext,
    });
    const controller = new AbortController();
    this.controller = controller;
    this.requestTimer = this.scheduler.set(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Awaited<ReturnType<typeof fetch>>;
    try {
      response = await this.send(`${this.endpoint}/v1/ingest`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(envelope),
        signal: controller.signal,
        credentials: 'omit',
      });
    } finally {
      if (this.requestTimer !== undefined) this.scheduler.clear(this.requestTimer);
      this.requestTimer = undefined;
      if (this.controller === controller) this.controller = undefined;
    }
    if (!this.on || generation !== this.generation) return;
    await this.handle(response, batch, generation);
  }

  private async handle(
    response: Awaited<ReturnType<typeof fetch>>,
    batch: QueuedEvent[],
    generation: number,
  ): Promise<void> {
    const status = response.status;
    if (status === 202 || PERMANENT.has(status)) {
      if (status === 202) {
        try {
          const ack = (await response.json()) as { rejected?: unknown };
          if (typeof ack.rejected === 'number' && ack.rejected > 0)
            this.losses += Math.min(batch.length, ack.rejected);
        } catch {
          /* an unreadable acknowledgement still means the batch was accepted */
        }
      } else {
        this.losses += batch.length;
      }
      if (!this.on || generation !== this.generation) return;
      const sent = new Set(batch.map((e) => e.id));
      this.queue = this.queue.filter((e) => !sent.has(e.id));
      this.failures = 0;
      if (status === 202) {
        this.permanent = 0;
        this.retryAt = 0;
      } else {
        this.permanent++;
        this.retryAt = this.now() + Math.min(3_600_000, 30_000 * 2 ** Math.min(this.permanent, 7));
      }
      this.persist();
      return;
    }
    const seconds = Number(response.headers.get('retry-after'));
    const valid = Number.isFinite(seconds) && seconds > 0;
    if (status === 429 || (status === 503 && valid)) {
      this.retryAt = this.now() + (valid ? Math.min(seconds, DAY / 1000) : 60) * 1000;
      return;
    }
    throw new Error('temporary ingest failure');
  }
}
