import { useEffect } from 'react';
import { Platform, Settings } from 'react-native';
import { router, type Href } from 'expo-router';
import { demoPath } from './domain/demoPath.ts';

/** Long enough for the front page to be there, so the opened one lies on top of it. */
const AFTER_MS = 1200;

/**
 * Builds for store pictures only (EXPO_PUBLIC_DEMO_SEED=1): opens the page named by the `-DemoRoute <path>` launch
 * argument, which iOS exposes through NSUserDefaults. Store builds never set the variable, so this does nothing there.
 */
export function useDemoRoute(): void {
  useEffect(() => {
    const seed = process.env.EXPO_PUBLIC_DEMO_SEED;
    if (seed !== '1' || Platform.OS !== 'ios') return undefined;
    const path = demoPath(seed, Platform.OS, Settings.get('DemoRoute'));
    if (path === null) return undefined;
    const timer = setTimeout(() => router.push(path as Href), AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
}
