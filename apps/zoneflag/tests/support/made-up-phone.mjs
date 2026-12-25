/** A phone made of JavaScript: a real SQLite, a folder tree in a Map, a bell that only writes down. */
import { DatabaseSync } from 'node:sqlite';

const shared = (globalThis.zoneflagPhone ??= {
  db: new DatabaseSync(':memory:'),
  files: new Map(),
  writesLeft: Infinity,
  bell: [],
  allows: true,
  alerts: [],
  sent: [],
  pick: null,
  camera: { granted: true, result: { canceled: true, assets: null } },
  kv: new Map(),
  reviews: 0,
  reviewFails: false,
  version: '1.0.0',
  log: [],
});
export const phone = shared;
export const wipe = () => {
  Object.assign(shared, {
    db: new DatabaseSync(':memory:'),
    files: new Map(),
    writesLeft: Infinity,
    bell: [],
    allows: true,
    alerts: [],
    sent: [],
    pick: null,
    kv: new Map(),
    reviews: 0,
    reviewFails: false,
    log: [],
  });
};

// react, react-native
export const useSyncExternalStore = (_, read) => read();
export const useCallback = (f) => f;
export const useEffect = () => undefined;
export const useRef = (current) => ({ current });
export const Platform = { OS: 'ios', select: (all) => all.ios ?? all.default };
export const useState = (first) => [typeof first === 'function' ? first() : first, () => undefined];
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => false,
  addEventListener: () => ({ remove: () => undefined }),
};
export const I18nManager = { isRTL: false };
export const useColorScheme = () => 'light';
export const useWindowDimensions = () => ({ width: 390, height: 844, scale: 3, fontScale: 1 });
export const AppState = { currentState: 'active' };
export const Alert = { alert: (...words) => shared.alerts.push(words) };

// expo-sqlite: writes fail once the phone is full
const spend = () => {
  if (shared.writesLeft <= 0) throw new Error('disk is full');
  shared.writesLeft -= 1;
};
export const openDatabaseSync = () => ({
  execSync: (sql) => shared.db.exec(sql),
  getAllSync: (sql) =>
    shared.db
      .prepare(sql)
      .all()
      .map((r) => ({ ...r })),
  runSync: (sql, ...values) => {
    spend();
    shared.log.push(sql.split(' ')[0]);
    return shared.db.prepare(sql).run(...values);
  },
  withTransactionSync: (work) => {
    shared.db.exec('BEGIN');
    try {
      work();
    } catch (e) {
      shared.db.exec('ROLLBACK');
      throw e;
    }
    shared.db.exec('COMMIT');
  },
});

// expo-notifications
export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date', CALENDAR: 'calendar' };
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => undefined;
export const getPermissionsAsync = async () => ({ granted: shared.allows });
export const requestPermissionsAsync = async () => ({ granted: shared.allows });
export const dismissAllNotificationsAsync = async () => undefined;
export const cancelAllScheduledNotificationsAsync = async () => {
  shared.bell = [];
};
export const scheduleNotificationAsync = async (n) => {
  shared.bell.push(n);
  return 'id';
};

// expo-haptics, expo-crypto
export const ImpactFeedbackStyle = { Light: 'light' };
export const NotificationFeedbackType = { Success: 'success' };
export const impactAsync = async () => undefined;
export const notificationAsync = async () => undefined;
export const randomUUID = () => crypto.randomUUID();

// expo-file-system
const uriOf = (parts) => parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
export const FileMode = { WriteOnly: 'w' };
const bytes = (x) => (typeof x === 'string' ? new TextEncoder().encode(x) : Uint8Array.from(x));
export class File {
  constructor(...parts) {
    this.uri = uriOf(parts);
  }
  get name() {
    return this.uri.split('/').at(-1);
  }
  get exists() {
    return shared.files.has(this.uri);
  }
  get size() {
    return shared.files.get(this.uri)?.length ?? 0;
  }
  create() {
    if (this.exists) throw new Error('it is there already');
    shared.files.set(this.uri, new Uint8Array(0));
  }
  async write(content) {
    spend();
    shared.files.set(this.uri, bytes(content));
  }
  async bytes() {
    if (!this.exists) throw new Error('no such file');
    return shared.files.get(this.uri);
  }
  open() {
    const { uri } = this;
    return {
      writeBytes: (b) => {
        spend();
        shared.files.set(uri, Buffer.concat([shared.files.get(uri), b]));
      },
      close: () => undefined,
    };
  }
  async move(to) {
    const target = to instanceof Directory ? new File(to, this.name) : to;
    shared.files.set(target.uri, await this.bytes());
    shared.files.delete(this.uri);
    this.uri = target.uri;
  }
  delete() {
    if (!shared.files.delete(this.uri)) throw new Error('no such file');
  }
  static async pickFileAsync() {
    if (shared.pick === null) return { canceled: true, result: null };
    shared.files.set('inbox/picked', shared.pick);
    return { canceled: false, result: new File('inbox/picked') };
  }
}
export class Directory {
  constructor(...parts) {
    this.uri = uriOf(parts);
  }
  get exists() {
    return true;
  }
  create() {}
  list() {
    return [...shared.files.keys()]
      .filter((k) => k.startsWith(`${this.uri}/`))
      .map((k) => new File(k));
  }
  delete() {
    for (const f of this.list()) f.delete();
  }
}
export const Paths = { document: 'documents', cache: 'cache' };

// expo-sharing, expo-print
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri, kind) => {
  shared.sent.push({ uri, kind, bytes: shared.files.get(uri) });
};
export const printToFileAsync = async ({ html }) => {
  shared.files.set('cache/print.pdf', bytes(html));
  return { uri: 'cache/print.pdf', numberOfPages: 1 };
};

// expo-image-picker, expo-image-manipulator
export const requestCameraPermissionsAsync = async () => ({ granted: shared.camera.granted });
export const launchCameraAsync = async () => shared.camera.result;
export const launchImageLibraryAsync = async () => shared.camera.result;
export const SaveFormat = { JPEG: 'jpeg' };
const image = (w, h) => ({
  width: w,
  height: h,
  release: () => undefined,
  saveAsync: async ({ base64 }) => {
    spend();
    shared.files.set('cache/smaller.jpg', new Uint8Array([0xff, 0xd8, 0xff, 1]));
    return { uri: 'cache/smaller.jpg', width: w, height: h, ...(base64 ? { base64: '/9j/' } : {}) };
  },
});
export const ImageManipulator = {
  manipulate: (from) => {
    let [w, h] = typeof from === 'string' ? [4000, 3000] : [from.width, from.height];
    const steps = {
      resize: ({ width, height }) => {
        const by = width ? width / w : height / h;
        [w, h] = [Math.round(w * by), Math.round(h * by)];
        return steps;
      },
      renderAsync: async () => image(w, h),
    };
    return steps;
  },
};

// expo-router, expo-store-review, expo-constants, expo-sqlite/kv-store
export const useFocusEffect = (f) => f();
export const requestReview = async () => {
  shared.log.push(`review with ${shared.kv.get('zoneflag-review-v1')}`);
  if (shared.reviewFails) throw new Error('not now');
  shared.reviews += 1;
};
const constants = {
  get expoConfig() {
    return { version: shared.version };
  },
  getItemSync: (k) => shared.kv.get(k) ?? null,
  setItemSync: (k, v) => {
    spend();
    shared.kv.set(k, v);
  },
};
export default constants;
