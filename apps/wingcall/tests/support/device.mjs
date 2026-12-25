/** Stand-ins for the native modules, so that the real state and service code runs in Node over a real SQLite. */
import { DatabaseSync } from 'node:sqlite';

export const device = {};
export function reset() {
  Object.assign(device, {
    db: new DatabaseSync(':memory:'),
    broken: false,
    full: false,
    grants: true,
    asked: 0,
    pending: new Map(),
    alerts: [],
    files: new Map(),
    shared: [],
    noSheet: false,
    pick: null,
    haptics: 0,
    completions: 0,
    os: 'ios',
  });
}
reset();

// react, react-native
export const useSyncExternalStore = (_subscribe, snapshot) => snapshot();
export const Platform = {
  get OS() {
    return device.os;
  },
};
export const Alert = { alert: (...words) => device.alerts.push(words) };
export const Share = { share: async ({ message }) => device.shared.push({ text: message }) };

// expo-sqlite
export const defaultDatabaseDirectory = '/data/SQLite';
export function openDatabaseSync() {
  const guard = (writes, work) => {
    if (device.broken) throw new Error('disk I/O error');
    if (writes && device.full) throw new Error('database or disk is full');
    return work();
  };
  return {
    execSync: (sql) => guard(false, () => device.db.exec(sql)),
    getAllSync: (sql, ...p) => guard(false, () => device.db.prepare(sql).all(...p)),
    runSync: (sql, ...p) => guard(true, () => device.db.prepare(sql).run(...p)),
    withTransactionSync(work) {
      device.db.exec('BEGIN');
      try {
        work();
        device.db.exec('COMMIT');
      } catch (e) {
        device.db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

// expo-notifications
export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const setNotificationHandler = () => {};
export const setNotificationChannelAsync = async () => {};
export const getPermissionsAsync = async () => ({ granted: device.asked > 0 && device.grants });
export const requestPermissionsAsync = async () => {
  device.asked += 1;
  return { granted: device.grants };
};
export const dismissAllNotificationsAsync = async () => {};
export const cancelAllScheduledNotificationsAsync = async () => device.pending.clear();
export const scheduleNotificationAsync = async (n) => device.pending.set(n.identifier, n);

// expo-file-system, expo-sharing, expo-print
export class File {
  constructor(where, name) {
    this.name = name ?? String(where).split('/').at(-1);
    this.uri = `file:///cache/${this.name}`;
  }
  get exists() {
    return device.files.has(this.name) || (device.broken && this.name === 'wingcall.db');
  }
  create() {
    device.files.set(this.name, '');
  }
  write(text) {
    device.files.set(this.name, text);
  }
  delete() {
    device.files.delete(this.name);
  }
  /** Moving the book away leaves the phone without one, and the next one opens. */
  moveSync(target) {
    device.files.set(target.name, 'damaged');
    Object.assign(device, { broken: false, db: new DatabaseSync(':memory:') });
  }
  async move(target) {
    device.files.set(target.name, device.files.get(this.name));
    device.files.delete(this.name);
  }
  static async pickFileAsync() {
    if (device.pick === null) return { canceled: true };
    const { text, size = text.length } = device.pick;
    return { canceled: false, result: { size, text: async () => text, delete() {} } };
  }
}
export class Directory {
  delete() {}
}
export const Paths = {
  cache: { list: () => [...device.files.keys()].map((name) => new File(name)) },
};
export const isAvailableAsync = async () => !device.noSheet;
export const shareAsync = async (uri, options) => {
  const name = uri.split('/').at(-1);
  device.shared.push({ name, text: device.files.get(name), ...options });
};
export const printToFileAsync = async ({ html }) => {
  device.files.set('print.pdf', `PDF of ${html}`);
  return { uri: 'file:///cache/print.pdf' };
};

// expo-haptics, expo-crypto, @foundry/review-request
export const NotificationFeedbackType = { Success: 'success' };
export const notificationAsync = async () => (device.haptics += 1);
export const selectionAsync = async () => {};
let next = 0;
export const randomUUID = () => `uuid-${(next += 1)}`;
export const createReviewRequest = () => ({ completed: () => (device.completions += 1) });
