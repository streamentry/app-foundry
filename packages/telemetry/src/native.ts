import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { Dimensions, Platform } from 'react-native';
import { nobleCipher } from './cipher.ts';
import {
  deriveAppId,
  pickConfigSource,
  resolveEnvironment,
  resolveTelemetryConfig,
} from './config.ts';
import { createTelemetryRuntime, inertRuntime, type TelemetryRuntime } from './runtime.ts';
import type { RandomSource, SyncStorage, TelemetryPlatform } from './types.ts';

/** Local storage in the app's own sandbox, through the key-value store the other Foundry packages use. */
const storage: SyncStorage = {
  get: (key) => Storage.getItemSync(key),
  set: (key, value) => {
    Storage.setItemSync(key, value);
  },
  remove: (key) => {
    Storage.removeItemSync(key);
  },
};

/** Hermes has no crypto.getRandomValues. expo-crypto reads the platform's secure random source. */
const random: RandomSource = { bytes: (length) => getRandomBytes(length) };

function platformName(): TelemetryPlatform {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'other';
}

function deviceClass(): string {
  const { width, height } = Dimensions.get('window');
  return Math.min(width, height) >= 600 ? 'tablet' : 'phone';
}

function currentLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

let cached: TelemetryRuntime | undefined;

/**
 * One runtime per JS context. Metro only inlines literal `process.env.EXPO_PUBLIC_*` reads, so each
 * variable is spelled out. All three are public by design: they ship inside the app binary.
 * With no valid configuration this returns an inert runtime and nothing is read or written.
 */
export function getNativeRuntime(events?: readonly string[]): TelemetryRuntime {
  if (cached) return cached;
  const expoConfig = Constants.expoConfig;
  const source = pickConfigSource(
    {
      endpoint: process.env.EXPO_PUBLIC_TELEMETRY_ENDPOINT,
      key: process.env.EXPO_PUBLIC_TELEMETRY_KEY,
      kid: process.env.EXPO_PUBLIC_TELEMETRY_KID,
    },
    expoConfig?.extra,
  );
  const config = resolveTelemetryConfig(source);
  if (config === null) {
    cached = inertRuntime;
    return cached;
  }
  const extra = expoConfig?.extra as
    { telemetry?: { appId?: unknown; environment?: unknown } } | undefined;
  const platform = platformName();
  const build =
    platform === 'ios' ? expoConfig?.ios?.buildNumber : expoConfig?.android?.versionCode;
  cached = createTelemetryRuntime({
    config,
    app: deriveAppId({
      platform,
      iosBundleIdentifier: expoConfig?.ios?.bundleIdentifier,
      androidPackage: expoConfig?.android?.package,
      override: extra?.telemetry?.appId,
    }),
    platform,
    environment: resolveEnvironment(
      process.env.EXPO_PUBLIC_TELEMETRY_ENV ?? extra?.telemetry?.environment,
      __DEV__,
    ),
    metadata: {
      version: expoConfig?.version,
      build: build === undefined ? undefined : String(build),
      os: String(Platform.Version),
      device: deviceClass(),
      locale: currentLocale(),
    },
    events,
    storage,
    cipher: nobleCipher,
    random,
  });
  return cached;
}
