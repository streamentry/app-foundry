import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEY_B64 } from './helpers.mjs';
import {
  deriveAppId,
  pickConfigSource,
  resolveEnvironment,
  resolveTelemetryConfig,
} from '../src/config.ts';

test('missing or partial configuration is a silent no-op (null)', () => {
  assert.equal(resolveTelemetryConfig({}), null);
  assert.equal(resolveTelemetryConfig(undefined), null);
  assert.equal(resolveTelemetryConfig({ endpoint: 'https://t.example' }), null);
  assert.equal(resolveTelemetryConfig({ key: KEY_B64 }), null);
  assert.equal(resolveTelemetryConfig({ endpoint: '', key: '' }), null);
});

test('valid configuration defaults kid to v1 and trims a trailing slash', () => {
  const config = resolveTelemetryConfig({ endpoint: 'https://t.example/', key: KEY_B64 });
  assert.deepEqual(config, { endpoint: 'https://t.example', key: KEY_B64, kid: 'v1' });
  assert.equal(
    resolveTelemetryConfig({ endpoint: 'https://t.example', key: KEY_B64, kid: 'v2' })?.kid,
    'v2',
  );
});

test('rejects http endpoints, malformed keys and unsafe key ids', () => {
  assert.equal(resolveTelemetryConfig({ endpoint: 'http://t.example', key: KEY_B64 }), null);
  assert.equal(resolveTelemetryConfig({ endpoint: 'https://', key: KEY_B64 }), null);
  assert.equal(resolveTelemetryConfig({ endpoint: 'https://t.example', key: 'short' }), null);
  assert.equal(
    resolveTelemetryConfig({ endpoint: 'https://t.example', key: 'A'.repeat(44) }),
    null,
    '33 bytes is not an AES-256 key',
  );
  assert.equal(
    resolveTelemetryConfig({ endpoint: 'https://t.example', key: KEY_B64, kid: 'bad kid' }),
    null,
  );
  assert.equal(
    resolveTelemetryConfig({ endpoint: 'https://t.example', key: KEY_B64, kid: 'x'.repeat(33) }),
    null,
  );
  assert.equal(resolveTelemetryConfig({ endpoint: 42, key: KEY_B64 }), null);
});

test('rejects endpoints that carry credentials, query strings or paths', () => {
  assert.equal(
    resolveTelemetryConfig({ endpoint: 'https://user:pass@t.example', key: KEY_B64 }),
    null,
  );
  assert.equal(resolveTelemetryConfig({ endpoint: 'https://t.example?x=1', key: KEY_B64 }), null);
  assert.equal(resolveTelemetryConfig({ endpoint: 'https://t.example/path', key: KEY_B64 }), null);
});

test('build-time environment variables win over app config extra', () => {
  const env = { endpoint: 'https://env.example', key: KEY_B64, kid: 'v9' };
  const extra = { telemetry: { endpoint: 'https://extra.example', key: KEY_B64 } };
  assert.deepEqual(pickConfigSource(env, extra), {
    endpoint: 'https://env.example',
    key: KEY_B64,
    kid: 'v9',
  });
  assert.deepEqual(pickConfigSource({}, extra), {
    endpoint: 'https://extra.example',
    key: KEY_B64,
    kid: undefined,
  });
  assert.deepEqual(pickConfigSource({}, undefined), {});
  assert.deepEqual(pickConfigSource({}, { telemetry: 'oops' }), {});
});

test('app id derives from the platform identifier and is lowercased', () => {
  assert.equal(
    deriveAppId({
      platform: 'ios',
      iosBundleIdentifier: 'App.Runlumi.RigAtlas',
      androidPackage: 'other.pkg',
    }),
    'app.runlumi.rigatlas',
  );
  assert.equal(
    deriveAppId({
      platform: 'android',
      iosBundleIdentifier: 'ios.id',
      androidPackage: 'App.Runlumi.RigAtlas',
    }),
    'app.runlumi.rigatlas',
  );
});

test('app id falls back to the other platform identifier, then null', () => {
  assert.equal(deriveAppId({ platform: 'ios', androidPackage: 'only.android' }), 'only.android');
  assert.equal(deriveAppId({ platform: 'android' }), null);
  assert.equal(deriveAppId({ platform: 'ios', iosBundleIdentifier: 'bad id with spaces' }), null);
});

test('an explicit override groups platforms deliberately', () => {
  assert.equal(
    deriveAppId({ platform: 'ios', iosBundleIdentifier: 'a.b', override: 'Group.App' }),
    'group.app',
  );
  assert.equal(
    deriveAppId({ platform: 'ios', iosBundleIdentifier: 'a.b', override: 'not valid' }),
    null,
    'a bad override disables rather than silently falling back',
  );
});

test('environment follows the build type unless explicitly set to a known value', () => {
  assert.equal(
    resolveEnvironment(undefined, true),
    'development',
    'dev builds never pollute production numbers',
  );
  assert.equal(resolveEnvironment(undefined, false), 'production');
  assert.equal(resolveEnvironment('staging', false), 'staging');
  assert.equal(resolveEnvironment('production', true), 'production');
  assert.equal(resolveEnvironment('prod', false), 'production');
  assert.equal(resolveEnvironment('qa', true), 'development');
});
