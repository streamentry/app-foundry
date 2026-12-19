import { Platform, Settings as RNSettings } from 'react-native';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('UnitminuteDemo') === 'on';
}

export type DemoRoute = 'today' | 'idle' | 'session' | 'claims';

/** `-UnitminuteDemoRoute today|idle|session|claims`. Defaults to `today`. Null when demo mode is off. */
export function demoRoute(): DemoRoute | null {
  if (!demoOn()) return null;
  const route: unknown = RNSettings.get('UnitminuteDemoRoute');
  return route === 'idle' || route === 'session' || route === 'claims' ? route : 'today';
}
