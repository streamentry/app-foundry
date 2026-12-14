import { createDecipheriv, randomBytes } from 'node:crypto';

export const KEY_B64 = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8'; // test-only vector key
export const KEY = Buffer.from(KEY_B64, 'base64url');

export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get: (k) => (map.has(k) ? map.get(k) : null),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

export function realRandom() {
  return { bytes: (n) => new Uint8Array(randomBytes(n)) };
}

/** Manual clock. */
export function fakeClock(start = Date.UTC(2026, 11, 14, 12, 0, 0)) {
  let t = start;
  return {
    now: () => t,
    set: (v) => {
      t = v;
    },
    advance: (ms) => {
      t += ms;
    },
  };
}

/** Records timers and runs them only when the test says so. */
export function fakeScheduler() {
  let nextId = 1;
  const timers = new Map();
  return {
    timers,
    set: (run, ms) => {
      const id = nextId++;
      timers.set(id, { run, ms });
      return id;
    },
    clear: (id) => {
      timers.delete(id);
    },
    delays: () => [...timers.values()].map((t) => t.ms),
    fireAll: () => {
      const all = [...timers.entries()];
      timers.clear();
      for (const [, t] of all) t.run();
    },
  };
}

export function response(status, { headers = {}, body = {} } = {}) {
  return {
    status,
    headers: { get: (name) => headers[name.toLowerCase()] ?? null },
    json: async () => body,
  };
}

/** Fetch double. `handler(call)` returns a response or throws. */
export function fakeFetch(handler = () => response(202, { body: { accepted: 1 } })) {
  const calls = [];
  const fn = async (url, init) => {
    const call = { url, init, body: JSON.parse(init.body) };
    calls.push(call);
    return handler(call, calls.length);
  };
  fn.calls = calls;
  return fn;
}

/** Decrypts like the service does, with node:crypto (independent of @noble/ciphers). */
export function decryptEnvelope(envelope, key = KEY) {
  const nonce = Buffer.from(envelope.nonce, 'base64url');
  const data = Buffer.from(envelope.ciphertext, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', key, nonce);
  decipher.setAAD(Buffer.from(`telemetry:v1:${envelope.kid}:POST:/v1/ingest`, 'utf8'));
  decipher.setAuthTag(data.subarray(data.length - 16));
  const plain = Buffer.concat([
    decipher.update(data.subarray(0, data.length - 16)),
    decipher.final(),
  ]);
  return JSON.parse(plain.toString('utf8'));
}

export const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Builds client options on fakes. `cipher` must be supplied by the test (the real nobleCipher). */
export function baseOptions(cipher, over = {}) {
  const clock = over.clock ?? fakeClock();
  const scheduler = over.scheduler ?? fakeScheduler();
  const storage = over.storage ?? memoryStorage();
  const fetch = over.fetch ?? fakeFetch();
  return {
    clock,
    scheduler,
    storage,
    fetch,
    options: {
      endpoint: 'https://telemetry.example.test',
      key: KEY_B64,
      kid: 'v1',
      app: 'app.example.tiny',
      platform: 'ios',
      environment: 'production',
      version: '1.2.3',
      os: '18.1',
      device: 'phone',
      locale: 'en-US',
      events: ['export_used'],
      enabled: true,
      storage,
      fetch,
      cipher,
      random: over.random ?? realRandom(),
      now: clock.now,
      scheduler,
      ...(over.options ?? {}),
    },
  };
}
