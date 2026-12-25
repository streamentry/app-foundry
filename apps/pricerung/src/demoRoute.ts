import { useEffect } from 'react';
import { Platform, Settings } from 'react-native';
import { router, type Href } from 'expo-router';
import { demoPath } from './domain/demoPath.ts';

/** Long enough for the first screen to be on the stack, so the pushed screen has something behind it. */
const AFTER_FIRST_SCREEN_MS = 1200;

/**
 * Screenshot builds only (EXPO_PUBLIC_DEMO_SEED=1): opens the screen named by the `-DemoRoute <path>` launch
 * argument, which iOS exposes through NSUserDefaults. Opening a URL with `simctl openurl` would show an
 * "Open in …?" prompt in every capture. Store builds never set the variable, so this does nothing there.
 */
export function useDemoRoute(): void {
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1' || Platform.OS !== 'ios') return;
    const route = demoPath(Settings.get('DemoRoute'));
    if (route === null) return;
    const timer = setTimeout(() => router.push(route as Href), AFTER_FIRST_SCREEN_MS);
    return () => clearTimeout(timer);
  }, []);
}
