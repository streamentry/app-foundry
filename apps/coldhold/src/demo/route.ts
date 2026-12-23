import { useEffect } from 'react';
import { Platform, Settings } from 'react-native';
import { router, type Href } from 'expo-router';

/**
 * Screenshot builds only (EXPO_PUBLIC_DEMO_SEED=1): opens the screen named by the `-DemoRoute <path>` launch
 * argument, which iOS exposes through NSUserDefaults. Opening a URL with `simctl openurl` would show an
 * "Open in …?" prompt in every capture. Production builds never set the variable, so this does nothing there.
 */
export function useDemoRoute(): void {
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1' || Platform.OS !== 'ios') return;
    const route: unknown = Settings.get('DemoRoute');
    if (typeof route !== 'string' || !route.startsWith('/') || route === '/') return;
    const timer = setTimeout(() => router.push(route as Href), 1200);
    return () => clearTimeout(timer);
  }, []);
}
