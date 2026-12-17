import { Platform, Settings as RNSettings } from 'react-native';
import { DEMO_TEST_IDS } from './demoData.ts';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('LabtrendDemo') === 'on';
}

const TESTS: Readonly<Record<string, string>> = DEMO_TEST_IDS;

/** `-LabtrendDemoTest hba1c|ldl|egfr|vitd` selects that test on Home. */
export function demoTestId(): string | null {
  if (!demoOn()) return null;
  const key: unknown = RNSettings.get('LabtrendDemoTest');
  if (typeof key !== 'string' || !Object.hasOwn(TESTS, key)) return null;
  return TESTS[key] ?? null;
}

/** `-LabtrendDemoRoute medications|summary` opens that screen once Home has loaded. */
export function demoRoute(): '/medications' | '/summary' | null {
  if (!demoOn()) return null;
  const route: unknown = RNSettings.get('LabtrendDemoRoute');
  if (route === 'medications') return '/medications';
  if (route === 'summary') return '/summary';
  return null;
}
