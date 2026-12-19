import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveTelemetryEnv } from '../telemetry-env.mjs';

// Only the public test-vector key from the telemetry service repository. Never a real key.
const VECTOR_KEY = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8';
const script = fileURLToPath(new URL('../telemetry-env.mjs', import.meta.url));
const ENDPOINT = 'https://telemetry.example.test';

test('no secrets means no telemetry: nothing is exported', () => {
  assert.deepEqual(resolveTelemetryEnv({}), { vars: null });
});

test('the CI secrets map to the EXPO_PUBLIC variables the package reads', () => {
  const { vars } = resolveTelemetryEnv({
    TELEMETRY_ENDPOINT: ENDPOINT,
    TELEMETRY_KEY: VECTOR_KEY,
    TELEMETRY_KID: 'v1',
  });
  assert.deepEqual(vars, {
    EXPO_PUBLIC_TELEMETRY_ENDPOINT: ENDPOINT,
    EXPO_PUBLIC_TELEMETRY_KEY: VECTOR_KEY,
    EXPO_PUBLIC_TELEMETRY_KID: 'v1',
  });
});

test('a full ingest URL, padding and standard base64 are normalised', () => {
  const std = Buffer.from(VECTOR_KEY, 'base64url').toString('base64');
  const { vars } = resolveTelemetryEnv({ TELEMETRY_ENDPOINT: ENDPOINT + '/v1/ingest', TELEMETRY_KEY: std });
  assert.equal(vars.EXPO_PUBLIC_TELEMETRY_ENDPOINT, ENDPOINT);
  assert.equal(vars.EXPO_PUBLIC_TELEMETRY_KEY, VECTOR_KEY);
  assert.equal(vars.EXPO_PUBLIC_TELEMETRY_KID, 'v1', 'kid defaults to v1');
});

test('half-configured or malformed secrets fail the build instead of shipping silently', () => {
  for (const env of [
    { TELEMETRY_ENDPOINT: ENDPOINT },
    { TELEMETRY_KEY: VECTOR_KEY },
    { TELEMETRY_KID: 'v1' },
    { TELEMETRY_ENDPOINT: 'http://telemetry.example.test', TELEMETRY_KEY: VECTOR_KEY },
    { TELEMETRY_ENDPOINT: ENDPOINT + '/other', TELEMETRY_KEY: VECTOR_KEY },
    { TELEMETRY_ENDPOINT: ENDPOINT, TELEMETRY_KEY: VECTOR_KEY.slice(0, 40) },
    { TELEMETRY_ENDPOINT: ENDPOINT, TELEMETRY_KEY: VECTOR_KEY, TELEMETRY_KID: 'bad kid' },
  ]) {
    assert.ok(resolveTelemetryEnv(env).error, JSON.stringify(Object.keys(env)));
  }
});

test('the script never prints the key, in any mode', () => {
  const env = { PATH: process.env.PATH, TELEMETRY_ENDPOINT: ENDPOINT, TELEMETRY_KEY: VECTOR_KEY };
  for (const mode of ['--check', '--github-env']) {
    const dir = mkdtempSync(join(tmpdir(), 'tenv-'));
    const githubEnv = join(dir, 'env');
    writeFileSync(githubEnv, '');
    const run = spawnSync(process.execPath, [script, mode], {
      env: { ...env, GITHUB_ENV: githubEnv },
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(!run.stdout.includes(VECTOR_KEY) && !run.stderr.includes(VECTOR_KEY), mode);
    if (mode === '--github-env') {
      assert.match(readFileSync(githubEnv, 'utf8'), /^EXPO_PUBLIC_TELEMETRY_KEY=/m);
    }
  }
  const bad = spawnSync(process.execPath, [script, '--check'], {
    env: { PATH: process.env.PATH, TELEMETRY_KEY: VECTOR_KEY },
    encoding: 'utf8',
  });
  assert.equal(bad.status, 1);
  assert.ok(!bad.stderr.includes(VECTOR_KEY));
});
