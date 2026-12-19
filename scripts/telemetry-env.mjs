// Maps the release secrets to the build-time variables @foundry/telemetry reads, and validates them
// without ever printing a value.
//
//   Secret (GitHub Actions / EAS / shell)  ->  Variable inlined by Metro at bundle time
//   TELEMETRY_ENDPOINT  https://telemetry.runlumi.app  (origin; a trailing /v1/ingest is accepted)
//                                          ->  EXPO_PUBLIC_TELEMETRY_ENDPOINT (origin only)
//   TELEMETRY_KEY       32-byte ingestion key, base64url (43 characters, no padding; standard
//                       base64 or padding is accepted and normalised)
//                                          ->  EXPO_PUBLIC_TELEMETRY_KEY
//   TELEMETRY_KID       key id, 1-32 of A-Z a-z 0-9 _ - (default v1)
//                                          ->  EXPO_PUBLIC_TELEMETRY_KID
//
// Usage:
//   node scripts/telemetry-env.mjs --check        report present/absent/invalid (exit 1 if invalid)
//   node scripts/telemetry-env.mjs --github-env   append the variables to $GITHUB_ENV
//   eval "$(node scripts/telemetry-env.mjs --shell)"   export them into a build shell
//
// With none of the three secrets set, nothing is exported and the build sends and stores nothing.
// Setting only some of them is an error, so a release never ships half-configured by accident.
// The ingestion key is public by design (it ships inside the app); it is still kept out of logs.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const KID = /^[A-Za-z0-9_-]{1,32}$/;

function normaliseEndpoint(raw) {
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    return { error: 'TELEMETRY_ENDPOINT is not a URL' };
  }
  if (url.protocol !== 'https:') return { error: 'TELEMETRY_ENDPOINT must use https' };
  if (url.username || url.password || url.search || url.hash) {
    return { error: 'TELEMETRY_ENDPOINT must not carry credentials, a query or a fragment' };
  }
  const path = url.pathname.replace(/\/+$/, '');
  if (path !== '' && path !== '/v1/ingest') {
    return { error: 'TELEMETRY_ENDPOINT must be the service origin (or origin + /v1/ingest)' };
  }
  return { value: url.origin };
}

function normaliseKey(raw) {
  const text = raw.trim().replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return { error: 'TELEMETRY_KEY is not base64url' };
  const bytes = Buffer.from(text, 'base64url');
  if (bytes.length !== 32 || bytes.toString('base64url') !== text) {
    return { error: 'TELEMETRY_KEY must decode to exactly 32 bytes' };
  }
  return { value: text };
}

/** Pure: returns the variables to export, `null` when unconfigured, or an error message. */
export function resolveTelemetryEnv(env) {
  const endpoint = env.TELEMETRY_ENDPOINT ?? '';
  const key = env.TELEMETRY_KEY ?? '';
  const kid = env.TELEMETRY_KID ?? '';
  if (!endpoint && !key && !kid) return { vars: null };
  if (!endpoint || !key) {
    return { error: 'set TELEMETRY_ENDPOINT and TELEMETRY_KEY together (TELEMETRY_KID is optional)' };
  }
  const e = normaliseEndpoint(endpoint);
  if (e.error) return { error: e.error };
  const k = normaliseKey(key);
  if (k.error) return { error: k.error };
  const id = kid.trim() || 'v1';
  if (!KID.test(id)) return { error: 'TELEMETRY_KID must be 1-32 characters of A-Z a-z 0-9 _ -' };
  return {
    vars: {
      EXPO_PUBLIC_TELEMETRY_ENDPOINT: e.value,
      EXPO_PUBLIC_TELEMETRY_KEY: k.value,
      EXPO_PUBLIC_TELEMETRY_KID: id,
    },
  };
}

const shellQuote = (value) => `'${value.replace(/'/g, `'\\''`)}'`;

function main(argv, env) {
  const mode = argv[0] ?? '--check';
  const result = resolveTelemetryEnv(env);
  if (result.error) {
    process.stderr.write(`telemetry config invalid: ${result.error}\n`);
    return 1;
  }
  if (mode === '--check') {
    process.stderr.write(
      result.vars
        ? 'telemetry config: present and valid (values not shown)\n'
        : 'telemetry config: absent; this build sends and stores nothing\n',
    );
    return 0;
  }
  if (!result.vars) {
    process.stderr.write('telemetry config: absent; this build sends and stores nothing\n');
    return 0;
  }
  if (mode === '--github-env') {
    const file = env.GITHUB_ENV;
    if (!file) {
      process.stderr.write('GITHUB_ENV is not set\n');
      return 1;
    }
    appendFileSync(file, Object.entries(result.vars).map(([k, v]) => `${k}=${v}\n`).join(''));
    process.stderr.write('telemetry config: exported to the job environment (values not shown)\n');
    return 0;
  }
  if (mode === '--shell') {
    process.stdout.write(
      Object.entries(result.vars)
        .map(([k, v]) => `export ${k}=${shellQuote(v)}`)
        .join('\n') + '\n',
    );
    process.stderr.write('telemetry config: present and valid (values not shown)\n');
    return 0;
  }
  process.stderr.write('Usage: telemetry-env.mjs --check | --github-env | --shell\n');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2), process.env));
}
