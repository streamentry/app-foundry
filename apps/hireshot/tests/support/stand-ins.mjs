/** Stand-ins for the native modules. State lives in `globalThis.bench`; see `bench.mjs`. */
import { createHash } from 'node:crypto';

const b = globalThis.bench;
const bytesOf = (value) =>
  typeof value === 'string' ? new TextEncoder().encode(value) : new Uint8Array(value);

// @foundry/review-request
export const createReviewRequest = () => ({ completed: () => (b.tasks += 1) });

// expo-crypto
export const randomUUID = () => {
  b.ids += 1;
  return `10000000-0000-4000-8000-${String(b.ids).padStart(12, '0')}`;
};
export const CryptoDigestAlgorithm = { SHA256: 'SHA-256' };
export const digest = async (_, data) => {
  const sum = createHash('sha256').update(data).digest();
  return sum.buffer.slice(sum.byteOffset, sum.byteOffset + sum.length);
};

// expo-haptics
export const ImpactFeedbackStyle = { Light: 'light' };
export const NotificationFeedbackType = { Success: 'success' };
export const impactAsync = async () => undefined;
export const notificationAsync = async () => undefined;

// react, react-native
export const useSyncExternalStore = (_, read) => read();
export const Platform = {
  get OS() {
    return b.os;
  },
};
export const Alert = {
  alert: (title, message, buttons) => b.alerts.push({ title, message, buttons }),
};

// expo-sqlite: a real SQLite
const write = () => {
  if (b.room <= 0) throw new Error('disk is full');
  b.room -= 1;
};
export const openDatabaseSync = () => {
  if (b.locked) throw new Error('cannot open');
  return {
    execSync: (sql) => b.db.exec(sql),
    getFirstSync: (sql, ...args) => b.db.prepare(sql).get(...args) ?? null,
    getAllSync: (sql, ...args) => b.db.prepare(sql).all(...args),
    runSync: (sql, ...args) => {
      write();
      return b.db.prepare(sql).run(...args);
    },
    withTransactionSync: (work) => {
      b.db.exec('BEGIN');
      try {
        work();
        b.db.exec('COMMIT');
      } catch (error) {
        b.db.exec('ROLLBACK');
        throw error;
      }
    },
  };
};

// expo-notifications
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export const AndroidImportance = { DEFAULT: 3 };
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => undefined;
export const getPermissionsAsync = async () => ({ granted: b.allowed && b.asked > 0 });
export const requestPermissionsAsync = async () => {
  b.asked += 1;
  return { granted: b.allowed };
};
export const scheduleNotificationAsync = async (request) =>
  void b.bell.set(request.identifier, request);
export const cancelAllScheduledNotificationsAsync = async () => b.bell.clear();
export const dismissAllNotificationsAsync = async () => undefined;

// expo-file-system: whole paths, `null` for a folder
const join = (parts) => parts.map((p) => p.uri ?? p).join('/');
export class Directory {
  constructor(...parts) {
    this.uri = join(parts);
  }
  get exists() {
    return b.files.has(this.uri);
  }
  create() {
    b.files.set(this.uri, null);
  }
  delete() {
    for (const path of [...b.files.keys()])
      if (path === this.uri || path.startsWith(`${this.uri}/`)) b.files.delete(path);
  }
  list() {
    const inside = [...b.files.keys()].filter((p) => p.startsWith(`${this.uri}/`));
    return inside.map((p) => new File(p));
  }
}
export class File {
  constructor(...parts) {
    this.uri = join(parts);
  }
  get exists() {
    return b.files.has(this.uri);
  }
  get size() {
    return b.files.get(this.uri)?.length ?? 0;
  }
  create() {
    b.files.set(this.uri, new Uint8Array());
  }
  async bytes() {
    const data = b.files.get(this.uri);
    if (!data) throw new Error('no such file');
    return data;
  }
  async write(content) {
    b.files.set(this.uri, bytesOf(content));
  }
  delete() {
    if (b.stuck) throw new Error('busy');
    if (!b.files.delete(this.uri)) throw new Error('no such file');
  }
  async move(to) {
    if (b.files.has(to.uri)) throw new Error('already there');
    if (b.noMove) throw new Error('disk is full');
    b.files.set(to.uri, await this.bytes());
    b.files.delete(this.uri);
    this.uri = to.uri;
  }
  async copy(to) {
    b.files.set(to.uri, await this.bytes());
  }
  open() {
    const uri = this.uri;
    if (!b.files.has(uri)) throw new Error('no such file');
    return {
      offset: 0,
      close: () => (b.closed += 1),
      async readBytes(n) {
        const part = b.files.get(uri).slice(this.offset, this.offset + n);
        this.offset += part.length;
        return part;
      },
      async writeBytes(data) {
        if (b.disk < data.length) throw new Error('disk is full');
        b.disk -= data.length;
        const now = b.files.get(uri);
        const next = new Uint8Array(now.length + data.length);
        next.set(now);
        next.set(data, now.length);
        b.files.set(uri, next);
        this.offset = next.length;
      },
    };
  }
  static async pickFileAsync() {
    if (b.picked === null) return { canceled: true, result: null };
    if (b.os !== 'ios') return { canceled: false, result: new File(b.picked) };
    // iOS hands the app a copy of its own.
    b.files.set('cache/inbox', b.files.get(b.picked));
    return { canceled: false, result: new File('cache/inbox') };
  }
}
export const FileMode = { ReadOnly: 'r', WriteOnly: 'w' };
export const Paths = {
  cache: { uri: 'cache' },
  document: { uri: 'doc' },
  get availableDiskSpace() {
    return b.disk;
  },
};

// expo-sharing, expo-print
export const isAvailableAsync = async () => true;
export const shareAsync = async (uri) => void b.shared.push({ uri, data: b.files.get(uri) });
export const printToFileAsync = async ({ html }) => {
  b.printed.push(html);
  b.files.set('cache/print.pdf', bytesOf('%PDF'));
  return { uri: 'cache/print.pdf', numberOfPages: 1 };
};

// expo-image-manipulator: a picture is its size and some bytes
export const SaveFormat = { JPEG: 'jpeg' };
const picture = (width, height) => ({
  release: () => undefined,
  width,
  height,
  saveAsync: async ({ base64 }) => {
    b.renders += 1;
    const uri = `cache/render-${b.renders}.jpg`;
    b.files.set(
      uri,
      new Uint8Array([0xff, 0xd8, 0xff, 0xe0, b.renders % 256, ...new Array(200).fill(7)]),
    );
    return { uri, width, height, ...(base64 ? { base64: '/9j/AAAA' } : {}) };
  },
});
export const ImageManipulator = {
  manipulate: (source, { maxWidth = Infinity } = {}) => {
    if (typeof source === 'string' && !b.files.get(source)) throw new Error('cannot read');
    let [w, h] = typeof source === 'string' ? b.camera : [source.width, source.height];
    const scale = Math.min(1, maxWidth / Math.max(w, h));
    [w, h] = [Math.round(w * scale), Math.round(h * scale)];
    const context = {
      resize: (to) => {
        [w, h] = [to.width, to.height];
        return context;
      },
      renderAsync: async () => picture(w, h),
    };
    return context;
  },
};
