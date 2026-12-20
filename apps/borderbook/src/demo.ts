import { useEffect, useRef } from 'react';
import { Platform, Settings as RNSettings } from 'react-native';
import { router, type Href } from 'expo-router';

/** Store-screenshot records. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

/** Screens a screenshot can open on, by the value of the iOS launch argument `-BorderbookDemo <value>`. */
const DEMO_ROUTES: Readonly<Record<string, Href | null>> = {
  on: null,
  trips: '/trips',
  plan: '/plan',
  balances: '/balances',
  planned: { pathname: '/trip-form', params: { id: 'demo-t13' } },
};

function demoValue(): string | null {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return null;
  const value: unknown = RNSettings.get('BorderbookDemo');
  return typeof value === 'string' && value in DEMO_ROUTES ? value : null;
}

export function demoOn(): boolean {
  return demoValue() !== null;
}

/** Opens the launch argument's screen once, after Home has loaded. Does nothing outside demo builds. */
export function useDemoRoute(ready: boolean): void {
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    const value = demoValue();
    const route = value ? DEMO_ROUTES[value] : null;
    if (route) router.push(route);
  }, [ready]);
}
