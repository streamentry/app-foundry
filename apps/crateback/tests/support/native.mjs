/** Stand-ins for the native modules, so that the real store and reminder code runs in Node on a real SQLite. */
import { DatabaseSync } from 'node:sqlite';

export const phone = {
  file: new DatabaseSync(':memory:'),
  /** Writes that still succeed before the phone is full. */
  writesLeft: Infinity,
  /** Makes the phone refuse to open the book at all. */
  locked: false,
  granted: true,
  scheduled: [],
  alerts: [],
  cache: new Map(),
  shared: [],
};
/** Everything but the stored file back to a phone in good order. */
export const refresh = () => {
  Object.assign(phone, {
    writesLeft: Infinity,
    locked: false,
    granted: true,
    scheduled: [],
    alerts: [],
    cache: new Map(),
    shared: [],
  });
};
export const reset = () => {
  phone.file = new DatabaseSync(':memory:');
  refresh();
};

// expo-sqlite
const usable = () => {
  if (phone.locked) throw new Error('unable to open database file');
};
export const openDatabaseSync = () => ({
  execSync: (sql) => {
    usable();
    phone.file.exec(sql);
  },
  getAllSync: (sql) => {
    usable();
    return phone.file
      .prepare(sql)
      .all()
      .map((row) => ({ ...row }));
  },
  runSync: (sql, ...params) => {
    if (phone.writesLeft <= 0) throw new Error('database or disk is full');
    phone.writesLeft -= 1;
    return phone.file.prepare(sql).run(...params);
  },
  withTransactionSync: (work) => {
    phone.file.exec('BEGIN');
    try {
      work();
      phone.file.exec('COMMIT');
    } catch (e) {
      phone.file.exec('ROLLBACK');
      throw e;
    }
  },
});

// react
export const useSyncExternalStore = (_, get) => get();

// react-native
export const Platform = { OS: 'ios' };
export const Alert = {
  alert: (title, message, buttons = [], options = {}) =>
    phone.alerts.push({ title, message, buttons, options }),
};

// expo-notifications
export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => undefined;
export const getPermissionsAsync = async () => ({ granted: phone.granted });
export const requestPermissionsAsync = async () => ({ granted: phone.granted });
export const dismissAllNotificationsAsync = async () => undefined;
export const cancelAllScheduledNotificationsAsync = async () => {
  phone.scheduled = [];
};
export const scheduleNotificationAsync = async (request) => {
  phone.scheduled.push(request);
};

// expo-file-system and expo-sharing: a cache folder of named texts
export class File {
  constructor(_, name) {
    this.name = name;
    this.uri = `cache/${name}`;
  }
  create() {
    phone.cache.set(this.name, '');
  }
  write(text) {
    phone.cache.set(this.name, text);
  }
  delete() {
    phone.cache.delete(this.name);
  }
}
export const Paths = {
  cache: { list: () => [...phone.cache.keys()].map((name) => new File(null, name)) },
};
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri) => {
  phone.shared.push({ uri, text: phone.cache.get(uri.replace('cache/', '')) });
};
