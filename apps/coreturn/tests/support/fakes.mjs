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

// expo-file-system, expo-sharing
export class File {
  constructor(folder, name) {
    this.name = name;
    this.uri = `${folder.uri}/${name}`;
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
  write(text) {
    phone.cache.set(this.name, text);
  }
  create() {
    this.write('');
  }
  delete() {
    phone.cache.delete(this.name);
  }
}
const cache = {
  uri: 'cache',
  list: () => [...phone.cache.keys()].map((name) => new File(cache, name)),
};
export const Paths = { cache };
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri) => {
  phone.shared.push({ uri, text: phone.cache.get(uri.slice('cache/'.length)) });
};
