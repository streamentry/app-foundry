export type Property = string | number | boolean;
export type TelemetryPlatform = 'ios' | 'android' | 'other';
export type TelemetryEnvironment = 'production' | 'development' | 'staging';
export type ConsentState = 'unset' | 'granted' | 'denied';

/** Synchronous key-value storage. The native runtime backs it with expo-sqlite/kv-store. */
export interface SyncStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

/** Cryptographically secure bytes. The native runtime backs it with expo-crypto. */
export interface RandomSource {
  bytes(length: number): Uint8Array;
}

/** AES-256-GCM sealing. Output is ciphertext followed by the 16-byte tag. */
export interface Cipher {
  seal(key: Uint8Array, nonce: Uint8Array, aad: Uint8Array, plaintext: Uint8Array): Uint8Array;
}

export interface Scheduler {
  set(run: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

/** What the service needs to receive events. All three come from build-time configuration. */
export interface TelemetryConfig {
  endpoint: string;
  key: string;
  kid: string;
}

export interface EventMetadata {
  version?: string;
  os?: string;
  device?: string;
  locale?: string;
  build?: string;
  sdk_version?: string;
}

export interface QueuedEvent {
  id: string;
  install_id: string;
  session_id?: string;
  name: string;
  occurred_at: number;
  props: Record<string, Property>;
  metadata?: EventMetadata;
}
