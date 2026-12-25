/**
 * A pretend phone. The real storage, action, file and nudge code runs in Node against these stand-ins; the database is a
 * real SQLite. Import this file first, then load app modules with `await import(...)`.
 */
import { register } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

const FAKES = [
  '@foundry/review-request',
  'expo-crypto',
  'expo-file-system',
  'expo-haptics',
  'expo-notifications',
  'expo-sharing',
  'expo-sqlite',
  'react',
  'react-native',
];
const loader = `export const resolve = (name, context, next) => ${JSON.stringify(FAKES)}.includes(name)
  ? { url: ${JSON.stringify(new URL('./fakes.mjs', import.meta.url).href)}, shortCircuit: true } : next(name, context);`;
register(`data:text/javascript,${encodeURIComponent(loader)}`);

const fresh = () => ({
  os: 'ios',
  db: new DatabaseSync(':memory:'),
  locked: false,
  /** Writes left before the phone is full. */
  room: Infinity,
  writes: 0,
  alerts: [],
  allowed: true,
  asked: 0,
  bell: new Map(),
  cache: new Map(),
  shared: [],
  picked: null,
  tasks: 0,
  buzz: 0,
});
export const phone = (globalThis.pretendPhone = fresh());
export const newPhone = (over = {}) => Object.assign(phone, fresh(), over);
/** Lets work that waits in promises finish. */
export const calm = async () => {
  for (let i = 0; i < 20; i += 1) await new Promise((done) => setImmediate(done));
};
