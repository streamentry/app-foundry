import { Platform, Settings as RNSettings } from 'react-native';
import { demoRoute, type DemoRoute } from './demoRoute.ts';

/** Store-screenshot records. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

/** On with `-ParentlogDemo on`, or with any `-DemoRoute` (the shared screenshot script's launch argument). */
export function demoOn(): boolean {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return false;
  return RNSettings.get('ParentlogDemo') === 'on' || typeof RNSettings.get('DemoRoute') === 'string';
}

/** The screen named by the iOS launch argument -DemoRoute (/handover-form, /entry, /expenses, /report), or null. */
export function demoScreen(): DemoRoute | null {
  return demoOn() ? demoRoute(RNSettings.get('DemoRoute')) : null;
}
