import { Platform, Settings as RNSettings } from 'react-native';
import type { TabId } from './ui/theme';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('IepbinderDemo') === 'on';
}

const TABS: readonly TabId[] = ['overview', 'meetings', 'incidents', 'claims'];

/** `-IepbinderDemoTab overview|meetings|incidents|claims` opens that tab. */
export function demoTab(): TabId | null {
  if (!demoOn()) return null;
  const t: unknown = RNSettings.get('IepbinderDemoTab');
  return TABS.find((id) => id === t) ?? null;
}
