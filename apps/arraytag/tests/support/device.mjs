/** What the app touches on a phone, made up in memory. The database is a real SQLite. */
import { DatabaseSync } from 'node:sqlite';

const good = () => ({
  opens: true,
  room: Infinity,
  permission: 'undetermined',
  willAllow: true,
  scheduled: new Map(),
  schedules: 0,
  alerts: [],
  files: new Map(),
  shared: [],
  sheet: true,
  picked: null,
  completed: 0,
  os: 'ios',
});
export const device = { ...good(), sql: new DatabaseSync(':memory:') };
/** A new launch: the same disk, everything else in order again. */
export const relaunch = () => Object.assign(device, good());
export const blank = () => Object.assign(device, good(), { sql: new DatabaseSync(':memory:') });

const guard = () => {
  if (!device.opens) throw new Error('disk I/O error');
};
export function openDatabaseSync() {
  guard();
  return {
    execSync: (q) => device.sql.exec(q),
    getAllSync: (q, ...a) => (
      guard(),
      device.sql
        .prepare(q)
        .all(...a)
        .map((r) => ({ ...r }))
    ),
    runSync: (q, ...a) => {
      if (device.room-- <= 0) throw new Error('database or disk is full');
      return device.sql.prepare(q).run(...a);
    },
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

export const useSyncExternalStore = (_, get) => get();
export const Platform = {
  get OS() {
    return device.os;
  },
};
export const Alert = {
  alert: (title, body, buttons) => device.alerts.push({ title, body, buttons }),
};

export const AndroidImportance = { DEFAULT: 5 };
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const setNotificationHandler = () => {};
export const setNotificationChannelAsync = async () => null;
const permission = () => ({ granted: device.permission === 'granted' });
export const getPermissionsAsync = async () => permission();
export const requestPermissionsAsync = async () => {
  if (device.permission === 'undetermined')
    device.permission = device.willAllow ? 'granted' : 'denied';
  return permission();
};
export const dismissAllNotificationsAsync = async () => {};
export const cancelAllScheduledNotificationsAsync = async () => device.scheduled.clear();
export const getAllScheduledNotificationsAsync = async () => [...device.scheduled.values()];
export const scheduleNotificationAsync = async (n) => {
  device.schedules += 1;
  device.scheduled.set(n.identifier, n);
};

const under = (dir) => [...device.files.keys()].filter((k) => k.startsWith(`${dir}/`));
const join = (parts) => parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
export class Directory {
  constructor(...parts) {
    this.uri = join(parts);
  }
  get exists() {
    return under(this.uri).length > 0;
  }
  create() {
    device.files.set(`${this.uri}/.`, '');
  }
  delete() {
    for (const k of under(this.uri)) device.files.delete(k);
  }
}
export class File {
  constructor(...parts) {
    this.uri = join(parts);
  }
  create() {
    device.files.set(this.uri, '');
  }
  write(text) {
    device.files.set(this.uri, text);
  }
  async move(to) {
    device.files.set(to.uri, device.files.get(this.uri));
    device.files.delete(this.uri);
  }
  static async pickFileAsync() {
    const { picked } = device;
    if (picked === null) return { canceled: true, result: null };
    const result = {
      size: picked.length,
      text: async () => picked,
      delete: () => (device.picked = null),
    };
    return { canceled: false, result };
  }
}
export const Paths = { cache: 'cache' };
export const printToFileAsync = async ({ html }) => {
  device.files.set('cache/Print/abc.pdf', html);
  return { uri: 'cache/Print/abc.pdf', numberOfPages: 1 };
};
export const isAvailableAsync = async () => device.sheet;
export const shareAsync = async (uri, options) => {
  device.shared.push({ uri, text: device.files.get(uri), ...options });
};
export const createReviewRequest = () => ({ completed: () => (device.completed += 1) });
let made = 0;
export const randomUUID = () => `uuid-${(made += 1)}`;
export const NotificationFeedbackType = { Success: 's', Warning: 'w' };
export const notificationAsync = async () => {};
export const selectionAsync = async () => {};
