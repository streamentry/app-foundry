import type { System } from './measure.ts';
import {
  EARLIEST_HOUR,
  EMPTY_LOG,
  LATEST_HOUR,
  LINES,
  MAX_VISITS,
  NUDGE_KINDS,
  type NudgeLog,
  type NudgePrefs,
  type SentNudge,
} from './nudges.ts';

export interface Settings {
  /** Units for new plans; null until chosen, then the phone's language decides. */
  readonly system: System | null;
  readonly nudges: NudgePrefs;
  /** The reminder offer was answered. */
  readonly nudgeAsked: boolean;
  /** When the app was first opened on recent days, to find the usual hour. */
  readonly visits: readonly number[];
  readonly log: NudgeLog;
}
export const DEFAULT_SETTINGS: Settings = {
  system: null,
  nudges: { cut: false, shop: false, hour: null },
  nudgeAsked: false,
  visits: [],
  log: EMPTY_LOG,
};

/** Quilting patterns in English are written in inches in most countries. */
export const systemForTag = (tag: string): System =>
  tag === '' || tag.toLowerCase().startsWith('en') ? 'in' : 'cm';

type Fields = Readonly<Record<string, unknown>>;
const fieldsOf = (v: unknown): Fields =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Fields) : {};
const isCount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

function sentOf(v: unknown): readonly SentNudge[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((raw: unknown): SentNudge[] => {
    const { kind, line, at, planId } = fieldsOf(raw);
    const known = NUDGE_KINDS.find((k) => k === kind);
    return known &&
      isCount(line) &&
      line < LINES[known].length &&
      isCount(at) &&
      typeof planId === 'string'
      ? [{ kind: known, line, at, planId }]
      : [];
  });
}

/** Where the settings are kept. Each call is atomic on its own. */
export interface SettingsDrawer {
  get(): string | null;
  set(value: string): void;
}

/** Writes only after a successful read, so defaults can never replace settings that are merely out of reach. */
export function createSettingsFile(drawer: SettingsDrawer) {
  let readable = false;
  return {
    read(): { readonly settings: Settings; readonly readable: boolean } {
      try {
        const settings = parseSettings(drawer.get());
        readable = true;
        return { settings, readable };
      } catch {
        readable = false;
        return { settings: DEFAULT_SETTINGS, readable };
      }
    },
    write(settings: Settings): boolean {
      if (!readable) return false;
      try {
        drawer.set(JSON.stringify(settings));
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** Preferences only: whatever cannot be read goes back to its default, and reminders default to off. */
export function parseSettings(raw: string | null): Settings {
  let value: unknown = null;
  try {
    value = JSON.parse(raw ?? 'null');
  } catch {
    /* defaults below */
  }
  const f = fieldsOf(value);
  const n = fieldsOf(f.nudges);
  const log = fieldsOf(f.log);
  return {
    system: f.system === 'in' || f.system === 'cm' ? f.system : null,
    nudges: {
      cut: n.cut === true,
      shop: n.shop === true,
      hour:
        isCount(n.hour) && n.hour >= EARLIEST_HOUR && n.hour <= LATEST_HOUR
          ? n.hour
          : DEFAULT_SETTINGS.nudges.hour,
    },
    nudgeAsked: f.nudgeAsked === true,
    visits: Array.isArray(f.visits) ? f.visits.filter(isCount).slice(-MAX_VISITS) : [],
    log: {
      ignored: isCount(log.ignored) ? log.ignored : 0,
      history: sentOf(log.history),
      planned: sentOf(log.planned),
    },
  };
}
