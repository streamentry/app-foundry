import { Platform, Settings as RNSettings } from 'react-native';
import { demoRoute, type DemoRoute } from './demoRoute.ts';

/** Store-screenshot records. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

/** On with `-SololedgerDemo on`, or with any `-DemoRoute` (the shared screenshot script's launch argument). */
export function demoOn(): boolean {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return false;
  return RNSettings.get('SololedgerDemo') === 'on' || typeof RNSettings.get('DemoRoute') === 'string';
}

/** The screen named by the iOS launch argument -DemoRoute, or null. */
export function demoScreen(starts: { readonly current: string; readonly previous: string }): DemoRoute | null {
  return demoOn() ? demoRoute(RNSettings.get('DemoRoute'), starts) : null;
}
