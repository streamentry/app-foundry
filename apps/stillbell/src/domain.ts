import { addDays, dayKey, isDayKey } from './dates.ts';

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;
export const PRESETS = [5, 10, 15, 20, 30, 45] as const;
export const PREP_CHOICES = [0, 10, 30] as const;
export const INTERVAL_CHOICES = [0, 5, 10, 15] as const;
export const MAX_LOG = 2000;

export interface Settings {
  minutes: number;
  /** Seconds of quiet before the session starts. */
  prepSeconds: number;
  startBell: boolean;
  endBell: boolean;
  /** Minutes between interval bells; 0 = off. */
  intervalMinutes: number;
  /** Schedule a notification for the end, for when the screen locks. */
  lockAlert: boolean;
}

export const DEFAULT_SETTINGS: Settings = { minutes: 10, prepSeconds: 10, startBell: true, endBell: true, intervalMinutes: 0, lockAlert: false };

export const clampMinutes = (m: number): number => Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(m)));

/** "10:00", "9:05", "1:05:00". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
}

/** "1 h 30 min", "45 min". */
export function formatMinutes(total: number): string {
  const m = Math.round(total);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

export type Phase = 'prep' | 'running' | 'paused' | 'done';

/** A session is a pure value; time is passed in, never read. All times are epoch milliseconds. */
export interface Timer {
  phase: Phase;
  totalSeconds: number;
  prepSeconds: number;
  /** When the current phase ends (prep end while preparing, session end while running). */
  endAt: number;
  /** Milliseconds left when paused. */
  pausedLeftMs: number;
  /** The phase to return to after a pause. */
  resumePhase: 'prep' | 'running';
}

export function startTimer(now: number, minutes: number, prepSeconds: number): Timer {
  const totalSeconds = clampMinutes(minutes) * 60;
  const prep = Math.max(0, Math.round(prepSeconds));
  return prep > 0
    ? { phase: 'prep', totalSeconds, prepSeconds: prep, endAt: now + prep * 1000, pausedLeftMs: 0, resumePhase: 'prep' }
    : { phase: 'running', totalSeconds, prepSeconds: 0, endAt: now + totalSeconds * 1000, pausedLeftMs: 0, resumePhase: 'running' };
}

/** Moves prep to running, and running to done, when their time has passed. */
export function tick(t: Timer, now: number): Timer {
  if (t.phase === 'prep' && now >= t.endAt) return { ...t, phase: 'running', resumePhase: 'running', endAt: t.endAt + t.totalSeconds * 1000 };
  if (t.phase === 'running' && now >= t.endAt) return { ...t, phase: 'done' };
  return t;
}

export function pause(t: Timer, now: number): Timer {
  if (t.phase !== 'prep' && t.phase !== 'running') return t;
  return { ...t, phase: 'paused', resumePhase: t.phase, pausedLeftMs: Math.max(0, t.endAt - now) };
}

export function resume(t: Timer, now: number): Timer {
  if (t.phase !== 'paused') return t;
  return { ...t, phase: t.resumePhase, endAt: now + t.pausedLeftMs, pausedLeftMs: 0 };
}

/** Seconds left on the clock that is showing (prep countdown, or the session). */
export function secondsLeft(t: Timer, now: number): number {
  if (t.phase === 'paused') return Math.ceil(t.pausedLeftMs / 1000);
  if (t.phase === 'done') return 0;
  return Math.max(0, Math.ceil((t.endAt - now) / 1000));
}

/** Seconds of the session itself that have been sat (never counts preparation). */
export function sat(t: Timer, now: number): number {
  if (t.phase === 'done') return t.totalSeconds;
  const inPrep = (t.phase === 'prep') || (t.phase === 'paused' && t.resumePhase === 'prep');
  if (inPrep) return 0;
  return Math.min(t.totalSeconds, Math.max(0, t.totalSeconds - secondsLeft(t, now)));
}

export function progress(t: Timer, now: number): number {
  return t.totalSeconds === 0 ? 0 : sat(t, now) / t.totalSeconds;
}

/** Elapsed-second marks of interval bells, never at 0 and never within 5 s of the end. */
export function intervalMarks(totalSeconds: number, everyMinutes: number): number[] {
  if (everyMinutes <= 0) return [];
  const step = everyMinutes * 60;
  const marks: number[] = [];
  for (let s = step; s < totalSeconds - 5; s += step) marks.push(s);
  return marks;
}

export interface LogEntry { id: string; day: string; seconds: number; completed: boolean }

export function makeEntry(id: string, day: string, seconds: number, completed: boolean): LogEntry | null {
  if (!isDayKey(day) || !Number.isFinite(seconds)) return null;
  const s = Math.round(seconds);
  return s >= 30 ? { id, day, seconds: Math.min(s, MAX_MINUTES * 60), completed } : null; // under 30 s is not a sit
}

export interface Stats { sessionsToday: number; minutesToday: number; minutesWeek: number; streak: number; sessionsTotal: number }

export function statsOf(log: readonly LogEntry[], today: string): Stats {
  const weekStart = addDays(today, -6);
  let sessionsToday = 0, secToday = 0, secWeek = 0;
  const days = new Set<string>();
  for (const e of log) {
    days.add(e.day);
    if (e.day === today) { sessionsToday++; secToday += e.seconds; }
    if (e.day >= weekStart && e.day <= today) secWeek += e.seconds;
  }
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) { streak++; day = addDays(day, -1); }
  return { sessionsToday, minutesToday: Math.floor(secToday / 60), minutesWeek: Math.floor(secWeek / 60), streak, sessionsTotal: log.length };
}

export function parseLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set<string>();
  const out: LogEntry[] = [];
  for (const r of raw as unknown[]) {
    if (typeof r !== 'object' || r === null) continue;
    const x = r as Record<string, unknown>;
    if (typeof x.id !== 'string' || !x.id || ids.has(x.id) || typeof x.day !== 'string' || typeof x.seconds !== 'number') continue;
    const e = makeEntry(x.id, x.day, x.seconds, x.completed === true);
    if (!e) continue;
    ids.add(e.id);
    out.push(e);
  }
  return out.slice(-MAX_LOG);
}

export function parseSettings(raw: unknown): Settings {
  const x = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const pick = <T extends number>(v: unknown, allowed: readonly T[], d: T): T => (typeof v === 'number' && (allowed as readonly number[]).includes(v) ? (v as T) : d);
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  return {
    minutes: typeof x.minutes === 'number' && Number.isFinite(x.minutes) ? clampMinutes(x.minutes) : DEFAULT_SETTINGS.minutes,
    prepSeconds: pick(x.prepSeconds, PREP_CHOICES, DEFAULT_SETTINGS.prepSeconds),
    startBell: bool(x.startBell, DEFAULT_SETTINGS.startBell),
    endBell: bool(x.endBell, DEFAULT_SETTINGS.endBell),
    intervalMinutes: pick(x.intervalMinutes, INTERVAL_CHOICES, DEFAULT_SETTINGS.intervalMinutes),
    lockAlert: bool(x.lockAlert, DEFAULT_SETTINGS.lockAlert),
  };
}

export const todayKey = (now: Date = new Date()): string => dayKey(now);
