import { Platform, Settings as RNSettings } from 'react-native';
import type { Station } from './domain/index.ts';

/** Store-screenshot helpers. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1; store builds unset it. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const setting = (key: string): unknown => (DEMO_ENABLED && Platform.OS === 'ios' ? RNSettings.get(key) : undefined);

/** `-CareLedgerDemoStation 0..3` selects that station on Home. */
export function demoStation(): Station | null {
  const s: unknown = setting('CareLedgerDemoStation');
  const n = typeof s === 'string' ? Number(s) : typeof s === 'number' ? s : NaN;
  return n === 0 || n === 1 || n === 2 || n === 3 ? n : null;
}

/** `-CareLedgerDemoRoute bill/<id>|expenses|tasks` opens that screen once Home has loaded. */
export function demoRoute(): string | null {
  const r: unknown = setting('CareLedgerDemoRoute');
  if (typeof r !== 'string') return null;
  return /^(bill\/[A-Za-z0-9_-]{1,40}|expenses|tasks)$/.test(r) ? `/${r}` : null;
}
