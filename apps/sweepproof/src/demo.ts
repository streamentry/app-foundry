import { useEffect, useRef } from 'react';
import { router } from 'expo-router';
import { Platform, Settings as RNSettings } from 'react-native';
import { demoRoute } from './demoRoute.ts';

/** Store-screenshot records. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

/** On with `-SweepproofDemo on`, or with any `-DemoRoute` (the shared screenshot script's launch argument). */
export function demoOn(): boolean {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return false;
  return RNSettings.get('SweepproofDemo') === 'on' || typeof RNSettings.get('DemoRoute') === 'string';
}

/** Store screenshots only: once the records have loaded, opens the screen named by -DemoRoute, once. */
export function useDemoRoute(loading: boolean): void {
  const opened = useRef(false);
  useEffect(() => {
    if (loading || opened.current || !demoOn()) return;
    opened.current = true;
    const route = demoRoute(RNSettings.get('DemoRoute'));
    if (route) router.push(route);
  }, [loading]);
}
