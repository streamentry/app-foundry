/** A pretend phone: a real SQLite in memory, and lists of what the app asked the system to do. */
import { DatabaseSync } from 'node:sqlite';

const fresh = () => ({
  writes: Infinity,
  opens: true,
  allows: true,
  asked: 0,
  waiting: [],
  alerts: [],
  cache: new Map(),
  shared: [],
  shareFails: false,
  picked: null,
  buzzes: 0,
  completed: 0,
  scheduledTimes: 0,
});
export const phone = { ...fresh(), db: new DatabaseSync(':memory:') };
export const mend = () => Object.assign(phone, fresh());
export const wipe = () => Object.assign(phone, fresh(), { db: new DatabaseSync(':memory:') });

const opened = () => {
  if (!phone.opens) throw new Error('unable to open database file');
};
export const openDatabaseSync = () => {
  opened();
  return {
    execSync: (sql) => {
      opened();
      phone.db.exec(sql);
    },
    getAllSync: (sql, ...args) => {
      opened();
      return phone.db
        .prepare(sql)
        .all(...args)
        .map((r) => ({ ...r }));
    },
    runSync: (sql, ...args) => {
      if (phone.writes <= 0) throw new Error('database or disk is full');
      phone.writes -= 1;
      phone.db.prepare(sql).run(...args);
    },
    withTransactionSync: (work) => {
      phone.db.exec('BEGIN');
      try {
        work();
        phone.db.exec('COMMIT');
      } catch (e) {
        phone.db.exec('ROLLBACK');
        throw e;
      }
    },
  };
};

export const useSyncExternalStore = (_, read) => read();
export const Platform = { OS: 'ios' };
export const Alert = {
  alert: (title, body, buttons = []) => phone.alerts.push({ title, body, buttons }),
};

export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const setNotificationHandler = () => {};
export const setNotificationChannelAsync = async () => {};
export const getPermissionsAsync = async () => ({ granted: phone.allows && phone.asked > 0 });
export const requestPermissionsAsync = async () => {
  phone.asked += 1;
  return { granted: phone.allows };
};
export const dismissAllNotificationsAsync = async () => {};
export const getAllScheduledNotificationsAsync = async () => [...phone.waiting];
export const cancelScheduledNotificationAsync = async (id) => {
  phone.waiting = phone.waiting.filter((n) => n.identifier !== id);
};
/** As on both systems, a second one with the same identifier takes the place of the first. */
export const scheduleNotificationAsync = async (n) => {
  phone.waiting = [...phone.waiting.filter((w) => w.identifier !== n.identifier), n];
  phone.scheduledTimes += 1;
};

export class File {
  constructor(_, name) {
    this.name = name;
    this.uri = `file:///cache/${name}`;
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
  static async pickFileAsync() {
    if (phone.picked === null) return { canceled: true, result: null };
    const { text, size = text.length } = phone.picked;
    return {
      canceled: false,
      result: {
        size,
        text: async () => text,
        delete: () => {
          phone.picked = null;
        },
      },
    };
  }
}
export const Paths = {
  cache: { list: () => [...phone.cache.keys()].map((n) => new File(null, n)) },
};
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri, options) => {
  if (phone.shareFails) throw new Error('no sheet');
  phone.shared.push({
    name: uri.split('/').at(-1),
    text: phone.cache.get(uri.split('/').at(-1)),
    ...options,
  });
};

export const NotificationFeedbackType = { Success: 'success' };
export const notificationAsync = async () => {
  phone.buzzes += 1;
};
let ids = 0;
export const randomUUID = () => `id-${(ids += 1)}`;
export const createReviewRequest = () => ({
  completed: () => {
    phone.completed += 1;
  },
});
