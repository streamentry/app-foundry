const phone = globalThis.pretendPhone;

// @foundry/review-request
export const createReviewRequest = () => ({
  completed: () => {
    phone.tasks += 1;
  },
});
// expo-crypto, expo-haptics
export const randomUUID = () => crypto.randomUUID();
export const NotificationFeedbackType = { Success: 'success' };
export const notificationAsync = async () => {
  phone.buzz += 1;
};
// react, react-native
export const useSyncExternalStore = (_, read) => read();
export const Platform = {
  get OS() {
    return phone.os;
  },
};
export const Alert = {
  alert: (title, message, buttons) => phone.alerts.push({ title, message, buttons }),
};

// expo-sqlite
const open = () => {
  if (phone.locked) throw new Error('cannot open');
};
const write = () => {
  if (phone.room <= 0) throw new Error('disk is full');
  phone.room -= 1;
  phone.writes += 1;
};
export const openDatabaseSync = () => {
  open();
  return {
    execSync: (sql) => phone.db.exec(sql),
    getFirstSync: (sql, ...args) => phone.db.prepare(sql).get(...args) ?? null,
    getAllSync: (sql, ...args) => {
      open();
      return phone.db.prepare(sql).all(...args);
    },
    runSync: (sql, ...args) => {
      write();
      return phone.db.prepare(sql).run(...args);
    },
    withTransactionSync: (work) => {
      phone.db.exec('BEGIN');
      try {
        work();
        phone.db.exec('COMMIT');
      } catch (error) {
        phone.db.exec('ROLLBACK');
        throw error;
      }
    },
  };
};

// expo-notifications
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const AndroidImportance = { DEFAULT: 3 };
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => undefined;
export const getPermissionsAsync = async () => ({ granted: phone.allowed && phone.asked > 0 });
export const requestPermissionsAsync = async () => {
  phone.asked += 1;
  return { granted: phone.allowed };
};
export const scheduleNotificationAsync = async (request) => {
  phone.bell.set(request.identifier, request);
};
export const cancelAllScheduledNotificationsAsync = async () => phone.bell.clear();
export const dismissAllNotificationsAsync = async () => undefined;

// expo-file-system, expo-sharing: files by their whole path
const joined = (parts) => parts.map((part) => part.uri ?? part).join('/');
export class Directory {
  constructor(...parts) {
    this.uri = joined(parts);
  }
  get exists() {
    return phone.cache.has(this.uri);
  }
  create({ idempotent = false } = {}) {
    if (this.exists && !idempotent) throw new Error('already there');
    phone.cache.set(this.uri, null);
  }
  delete() {
    if (!this.exists) throw new Error('not there');
    for (const path of [...phone.cache.keys()])
      if (path === this.uri || path.startsWith(`${this.uri}/`)) phone.cache.delete(path);
  }
}
export class File {
  constructor(...parts) {
    this.uri = joined(parts);
  }
  static async pickFileAsync() {
    return phone.picked === null
      ? { canceled: true, result: null }
      : {
          canceled: false,
          result: {
            size: phone.picked.length,
            text: async () => phone.picked,
            delete: () => undefined,
          },
        };
  }
  create() {
    phone.cache.set(this.uri, '');
  }
  write(text) {
    phone.cache.set(this.uri, text);
  }
}
export const Paths = { cache: { uri: 'cache' } };
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri) => {
  phone.shared.push({ uri, text: phone.cache.get(uri) });
};
