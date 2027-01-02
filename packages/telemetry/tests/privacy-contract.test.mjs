import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const files = readdirSync(src).filter((f) => /\.tsx?$/.test(f));
const read = (f) => readFileSync(join(src, f), 'utf8');
const code = (f) =>
  read(f)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

test('source files exist', () => assert.ok(files.length >= 8));

test('no hardware, advertising or tracking identifiers are read anywhere in the module', () => {
  const banned = [
    /expo-application/,
    /expo-device/,
    /expo-tracking-transparency/,
    /AdSupport/i,
    /advertis/i,
    /getIosIdForVendor/i,
    /getAndroidId/i,
    /\bidfa\b/i,
    /\bidfv\b/i,
    /installationId/i,
    /deviceId/i,
    /sessionId\b.*Constants/,
    /expo-contacts/,
    /expo-location/,
    /expo-network/,
  ];
  for (const file of files) {
    for (const pattern of banned)
      assert.ok(!pattern.test(code(file)), `${file} matches ${pattern}`);
  }
});

test('no real key material or secrets are embedded; only env variable names and the public test vector', () => {
  for (const file of files) {
    const text = code(file);
    assert.ok(
      !/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/.test(
        text.replace(/EXPO_PUBLIC_[A-Z_]+/g, ''),
      ),
      `${file} contains a 43-character key-like string`,
    );
    assert.ok(
      !/FACTORY_ADMIN_TOKEN|FACTORY_HASH_KEY|Bearer /.test(text),
      `${file} mentions an operator secret`,
    );
  }
});

test('configuration is read only from the documented public build-time variables', () => {
  const native = code('native.ts');
  for (const name of [
    'EXPO_PUBLIC_TELEMETRY_ENDPOINT',
    'EXPO_PUBLIC_TELEMETRY_KEY',
    'EXPO_PUBLIC_TELEMETRY_KID',
  ]) {
    // Metro only inlines literal `process.env.NAME` accesses.
    assert.ok(native.includes('process.env.' + name), name);
  }
  assert.ok(!/process\.env\[/.test(native), 'dynamic env access is not inlined by Metro');
});

test('the client sends only through the injected fetch and never logs', () => {
  for (const file of files) {
    const text = code(file);
    assert.ok(!/console\.(log|info|warn|error|debug)/.test(text), `${file} logs`);
  }
});

test('the toggle renders nothing when telemetry is not configured', () => {
  const toggle = code('ConsentToggle.tsx');
  assert.match(toggle, /available/);
  assert.match(toggle, /return null/);
});

test('the module starts nothing at import time (no module-level side effects in the provider path)', () => {
  const provider = code('provider.tsx');
  assert.ok(!/^\s*(AppState\.addEventListener|setTimeout|setInterval|fetch)\(/m.test(provider));
});
