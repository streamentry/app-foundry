import { normalizeAppId } from './allowlist.ts';
import { base64urlDecode } from './encoding.ts';
import type { TelemetryConfig, TelemetryEnvironment } from './types.ts';

const KID = /^[A-Za-z0-9_-]{1,32}$/;

export interface RawConfig {
  endpoint?: unknown;
  key?: unknown;
  kid?: unknown;
}

/**
 * Validates build-time configuration. Returns null for anything missing or malformed, which turns
 * telemetry into a silent no-op. The key is the shared ingestion key, never an operator token.
 */
export function resolveTelemetryConfig(raw: RawConfig | undefined): TelemetryConfig | null {
  if (!raw || typeof raw.endpoint !== 'string' || typeof raw.key !== 'string') return null;
  const kid = raw.kid === undefined || raw.kid === '' ? 'v1' : raw.kid;
  if (typeof kid !== 'string' || !KID.test(kid)) return null;
  let url: URL;
  try {
    url = new URL(raw.endpoint);
  } catch {
    return null;
  }
  const bare =
    url.protocol === 'https:' &&
    url.hostname !== '' &&
    url.username === '' &&
    url.password === '' &&
    url.search === '' &&
    url.hash === '' &&
    (url.pathname === '/' || url.pathname === '');
  if (!bare) return null;
  try {
    if (base64urlDecode(raw.key).length !== 32) return null;
  } catch {
    return null;
  }
  return { endpoint: url.origin, key: raw.key, kid };
}

/** Build-time variables win over app config `extra.telemetry`. Per field, so a bare kid override works. */
export function pickConfigSource(env: RawConfig, extra: unknown): RawConfig {
  if (env.endpoint && env.key) return { endpoint: env.endpoint, key: env.key, kid: env.kid };
  const block =
    typeof extra === 'object' && extra !== null
      ? (extra as Record<string, unknown>).telemetry
      : undefined;
  if (typeof block !== 'object' || block === null) return {};
  const t = block as Record<string, unknown>;
  return { endpoint: t.endpoint, key: t.key, kid: t.kid };
}

/**
 * App id from the store identifier of the running platform, lowercased. An explicit override groups
 * platforms on purpose. A bad override disables telemetry instead of silently falling back.
 */
export function deriveAppId(input: {
  platform: string;
  iosBundleIdentifier?: unknown;
  androidPackage?: unknown;
  override?: unknown;
}): string | null {
  if (input.override !== undefined && input.override !== '') return normalizeAppId(input.override);
  const primary = input.platform === 'android' ? input.androidPackage : input.iosBundleIdentifier;
  const secondary = input.platform === 'android' ? input.iosBundleIdentifier : input.androidPackage;
  const chosen = primary !== undefined && primary !== '' ? primary : secondary;
  return normalizeAppId(chosen);
}

/** Environment from a build variable or app config. Unknown values fall back to the build type. */
export function resolveEnvironment(value: unknown, isDevBuild: boolean): TelemetryEnvironment {
  if (value === 'production' || value === 'development' || value === 'staging') return value;
  return isDevBuild ? 'development' : 'production';
}
