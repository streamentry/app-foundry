import { Platform, Settings as RNSettings } from 'react-native';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('PaintbidDemo') === 'on';
}

export type DemoRoute = 'quote' | 'breakdown' | 'room';

/** `-PaintbidDemoRoute quote|breakdown|room` opens that screen on the demo draft once Home has loaded. */
export function demoRoute(): DemoRoute | null {
  if (!demoOn()) return null;
  const route: unknown = RNSettings.get('PaintbidDemoRoute');
  return route === 'quote' || route === 'breakdown' || route === 'room' ? route : null;
}
