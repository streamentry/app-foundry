/**
 * A phone on the bench. The app's real storage, picture, backup and notification code runs in Node against stand-ins;
 * the database is a real SQLite. Import this file first, then load app modules with `await import(...)`.
 */
import { register } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

const NATIVE = [
  '@foundry/review-request',
  'expo-crypto',
  'expo-file-system',
  'expo-haptics',
  'expo-image-manipulator',
  'expo-notifications',
  'expo-print',
  'expo-sharing',
  'expo-sqlite',
  'react',
  'react-native',
];
const url = new URL('./stand-ins.mjs', import.meta.url).href;
const hook = `const native = new Set(${JSON.stringify(NATIVE)});
export const resolve = (name, context, next) =>
  native.has(name) ? { url: ${JSON.stringify(url)}, shortCircuit: true } : next(name, context);`;

const blank = () => ({
  os: 'ios',
  db: new DatabaseSync(':memory:'),
  locked: false,
  /** Database writes left before the phone is full. */
  room: Infinity,
  /** Bytes left on the disk. */
  disk: 1e12,
  noMove: false,
  stuck: false,
  files: new Map(),
  camera: [3024, 4032],
  renders: 0,
  ids: 0,
  closed: 0,
  alerts: [],
  allowed: true,
  asked: 0,
  bell: new Map(),
  shared: [],
  printed: [],
  picked: null,
  tasks: 0,
});
export const bench = (globalThis.bench = blank());
export const newPhone = (over = {}) => Object.assign(bench, blank(), over);
register(`data:text/javascript,${encodeURIComponent(hook)}`);
export const settle = async () => {
  for (let i = 0; i < 30; i += 1) await new Promise((done) => setImmediate(done));
};
