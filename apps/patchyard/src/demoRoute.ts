import { useEffect } from 'react';
import { Platform, Settings } from 'react-native';
import { router, type Href } from 'expo-router';
import { demoPath } from './core/demoPath.ts';

/** Long enough for the first screen to be there, so the pushed one lies on top of it. */
const AFTER_MS = 1200;

/**
 * Screenshot builds only (EXPO_PUBLIC_DEMO_SEED=1): opens the screen named by the `-DemoRoute <path>` launch
 * argument, which iOS exposes through NSUserDefaults. Opening a URL with `simctl openurl` would show an
 * "Open in …?" prompt in every capture. Store builds never set the variable, so this does nothing there.
 */
export function useDemoRoute(): void {
  useEffect(() => {
    // Checked here too, so a store build does not even read the launch arguments.
    if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1' || Platform.OS !== 'ios') return undefined;
    const asked: unknown = Settings.get('DemoRoute');
    const path = demoPath(process.env.EXPO_PUBLIC_DEMO_SEED, Platform.OS, asked);
    if (path === null) return undefined;
    const timer = setTimeout(() => router.push(path as Href), AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
}
