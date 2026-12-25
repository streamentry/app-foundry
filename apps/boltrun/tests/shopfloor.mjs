/** Stands in for the phone: SQLite in memory, and a record of everything the app asks the system for. */
import { DatabaseSync } from 'node:sqlite';
import { register } from 'node:module';

const NATIVE = [
  'react',
  'react-native',
  'expo-sqlite',
  'expo-notifications',
  'expo-file-system',
  'expo-sharing',
  'expo-print',
  'expo-haptics',
  'expo-crypto',
  '@foundry/review-request',
];
/** Every native import of the app's own code lands here instead. */
export function stand() {
  const here = JSON.stringify(import.meta.url);
  const code = `const N=${JSON.stringify(NATIVE)};export const resolve=(s,c,n)=>N.includes(s)?{url:${here},shortCircuit:true}:n(s,c);`;
  register(`data:text/javascript,${encodeURIComponent(code)}`);
}

export const floor = {};
export function clearFloor() {
  Object.assign(floor, {
    db: new DatabaseSync(':memory:'),
    full: false,
    locked: false,
    permission: 'undetermined',
    willAllow: true,
    pending: new Map(),
    scheduled: 0,
    said: [],
    files: new Map(),
    shared: [],
    shareBreaks: false,
    pick: null,
    finished: 0,
    printed: [],
  });
}
clearFloor();

const reach = () => {
  if (floor.locked) throw new Error('cannot open');
};
export const openDatabaseSync = () => {
  reach();
  return {
    execSync: (sql) => (reach(), void floor.db.exec(sql)),
    getFirstSync: (sql, ...a) => (reach(), floor.db.prepare(sql).get(...a) ?? null),
    getAllSync: (sql, ...a) => (
      reach(),
      floor.db
        .prepare(sql)
        .all(...a)
        .map((r) => ({ ...r }))
    ),
    runSync: (sql, ...a) => {
      if (floor.full) throw new Error('disk is full');
      floor.db.prepare(sql).run(...a);
    },
    withTransactionSync: (task) => {
      floor.db.exec('BEGIN');
      try {
        task();
        floor.db.exec('COMMIT');
      } catch (e) {
        floor.db.exec('ROLLBACK');
        throw e;
      }
    },
  };
};

export const useSyncExternalStore = (_, get) => get();
export const Platform = { OS: 'ios' };
export const Alert = { alert: (title, body, buttons) => floor.said.push({ title, body, buttons }) };
export const Share = {
  share: async ({ message }) => {
    if (floor.shareBreaks) throw new Error('no sheet');
    floor.shared.push({ message });
    return { action: 'sharedAction' };
  },
};

export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => null;
export const getPermissionsAsync = async () => ({ granted: floor.permission === 'granted' });
export const requestPermissionsAsync = async () => {
  floor.permission = floor.willAllow ? 'granted' : 'denied';
  return { granted: floor.willAllow };
};
export const dismissAllNotificationsAsync = async () => undefined;
export const getAllScheduledNotificationsAsync = async () => [...floor.pending.values()];
export const cancelScheduledNotificationAsync = async (id) => void floor.pending.delete(id);
export const scheduleNotificationAsync = async (n) => {
  floor.pending.set(n.identifier, n);
  floor.scheduled += 1;
  return n.identifier;
};

export class File {
  constructor(...parts) {
    this.uri = parts.map((p) => (typeof p === 'string' ? p : (p.uri ?? 'cache:'))).join('/');
  }
  get name() {
    return this.uri.split('/').at(-1);
  }
  create() {
    floor.files.set(this.name, '');
  }
  write(text) {
    floor.files.set(this.name, text);
  }
  delete() {
    floor.files.delete(this.name);
  }
  move(to) {
    floor.files.set(to.name, floor.files.get(this.name));
    floor.files.delete(this.name);
    this.uri = to.uri;
  }
  static async pickFileAsync() {
    if (!floor.pick) return { canceled: true, result: null };
    const { text, size = text.length } = floor.pick;
    return {
      canceled: false,
      result: { size, text: async () => text, delete: () => (floor.pick = null) },
    };
  }
}
export const Paths = {
  cache: {
    uri: 'cache:',
    list: () => [...floor.files.keys()].map((n) => new File(Paths.cache, n)),
  },
};
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri, options) => {
  if (floor.shareBreaks) throw new Error('no sheet');
  const name = uri.split('/').at(-1);
  floor.shared.push({ name, text: floor.files.get(name), ...options });
};
export const printToFileAsync = async ({ html }) => {
  floor.printed.push(html);
  floor.files.set('Print-1.pdf', `pdf of ${html.length}`);
  return { uri: 'cache:/Print-1.pdf' };
};

export const NotificationFeedbackType = { Success: 'success' };
export const notificationAsync = async () => undefined;
export const selectionAsync = async () => undefined;
let ids = 0;
export const randomUUID = () => `id-${(ids += 1)}`;
export const createReviewRequest = () => ({ completed: () => (floor.finished += 1) });
export const breathe = async () => {
  for (let i = 0; i < 60; i += 1) await new Promise((r) => setImmediate(r));
};
