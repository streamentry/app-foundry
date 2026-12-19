import { Platform, Settings as RNSettings } from 'react-native';
import { addDays, dayKey } from './dates.ts';
import { DEFAULT_SETTINGS, makeEntry, type LogEntry, type Settings } from './domain';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('StillbellDemo') === 'on';
}

/** `-StillbellDemoRoute session|settings|history` opens that screen. */
export function demoRoute(): string | null {
  if (!demoOn()) return null;
  const r: unknown = RNSettings.get('StillbellDemoRoute');
  return r === 'session' ? '/session?demo=1' : r === 'settings' ? '/settings' : r === 'history' ? '/history' : null;
}

export function demoData(now = new Date()): { settings: Settings; log: LogEntry[] } {
  const today = dayKey(now);
  const rows: [number, number][] = [[0, 600], [0, 1200], [-1, 900], [-2, 1200], [-3, 600], [-4, 1800], [-6, 900], [-9, 600]];
  const log = rows.map(([d, s], i) => makeEntry(`demo-${i}`, addDays(today, d), s, true)).filter((e): e is LogEntry => e !== null);
  return { settings: { ...DEFAULT_SETTINGS, minutes: 20, intervalMinutes: 0 }, log };
}
