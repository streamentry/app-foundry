import { useEffect } from 'react';
import { Platform, Settings } from 'react-native';
import { router, type Href } from 'expo-router';

/** Long enough for the first screen to be on the stack before the next one is pushed. */
const AFTER_START_MS = 1200;

/**
 * Screenshot builds only (EXPO_PUBLIC_DEMO_SEED=1): opens the screen named by the `-DemoRoute <path>` launch
 * argument, which iOS exposes through NSUserDefaults. Opening a URL with `simctl openurl` would show an
 * "Open in …?" prompt in every capture. Store builds never set the variable, so this does nothing there.
 */
export function useDemoRoute(): void {
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1' || Platform.OS !== 'ios') return;
    const route: unknown = Settings.get('DemoRoute');
    // Only a path inside the app, and not the first screen, which is already showing.
    if (typeof route !== 'string' || !/^\/[^/]/.test(route)) return;
    const timer = setTimeout(() => router.push(route as Href), AFTER_START_MS);
    return () => clearTimeout(timer);
  }, []);
}
