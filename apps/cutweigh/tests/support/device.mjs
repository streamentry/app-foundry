/** Stands in for the phone: SQLite is real and in memory, the rest writes down what it was asked to do. */
import { DatabaseSync } from 'node:sqlite';

const clean = () => ({
  storageWorks: true,
  /** Writes left before the disk is full. */
  room: Infinity,
  permission: 'unasked',
  willAllow: true,
  questions: 0,
  scheduled: new Map(),
  scheduleCalls: 0,
  alerts: [],
  files: new Map(),
  shared: [],
  sheetOpens: true,
  toPick: null,
  completed: 0,
});
export const device = { ...clean(), sql: new DatabaseSync(':memory:') };
export const reset = () => Object.assign(device, clean(), { sql: new DatabaseSync(':memory:') });

// react, react-native
export const useSyncExternalStore = (_, snapshot) => snapshot();
export const Platform = { OS: 'ios' };
export const Alert = { alert: (...said) => device.alerts.push(said) };

// expo-sqlite
const check = () => {
  if (!device.storageWorks) throw new Error('disk I/O error');
};
const write = (sql, args) => {
  if (device.room <= 0) throw new Error('database or disk is full');
  device.room -= 1;
  device.sql.prepare(sql).run(...args);
};
export function openDatabaseSync() {
  check();
  return {
    execSync: (sql) => {
      check();
      device.sql.exec(sql);
    },
    getAllSync: (sql, ...args) => {
      check();
      return device.sql.prepare(sql).all(...args);
    },
    runSync: (sql, ...args) => write(sql, args),
    withTransactionSync: (work) => {
      device.sql.exec('BEGIN');
      try {
        work();
      } catch (e) {
        device.sql.exec('ROLLBACK');
        throw e;
      }
      device.sql.exec('COMMIT');
    },
  };
}

// expo-notifications
export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const setNotificationHandler = () => {};
export const setNotificationChannelAsync = async () => {};
export const dismissAllNotificationsAsync = async () => {};
export const getPermissionsAsync = async () => ({ granted: device.permission === 'yes' });
export const requestPermissionsAsync = async () => {
  device.questions += 1;
  device.permission = device.willAllow ? 'yes' : 'no';
  return { granted: device.willAllow };
};
export const getAllScheduledNotificationsAsync = async () => [...device.scheduled.values()];
export const cancelScheduledNotificationAsync = async (id) => void device.scheduled.delete(id);
export const scheduleNotificationAsync = async (n) => {
  device.scheduleCalls += 1;
  device.scheduled.set(n.identifier, n);
};

// expo-file-system, expo-sharing
export class File {
  constructor(folder, name) {
    this.name = name;
    this.uri = `file://${folder.path}/${name}`;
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
  static async pickFileAsync() {
    const file = device.toPick;
    if (file === null) return { canceled: true, result: null };
    return {
      canceled: false,
      result: {
        size: file.size ?? file.text.length,
        text: async () => file.text,
        delete: () => {},
      },
    };
  }
}
const cache = {
  path: '/cache',
  list: () => [...device.files.keys()].map((n) => new File(cache, n)),
};
export const Paths = { cache };
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri, how) => {
  if (!device.sheetOpens) throw new Error('no sheet');
  const name = uri.split('/').at(-1);
  device.shared.push({ name, text: device.files.get(name), ...how });
};

// expo-haptics, expo-crypto, @foundry/review-request
export const NotificationFeedbackType = { Success: 'success' };
export const notificationAsync = async () => {};
let made = 0;
export const randomUUID = () => `made-${(made += 1)}`;
export const createReviewRequest = () => ({ completed: () => void (device.completed += 1) });
