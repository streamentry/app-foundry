import { Platform, Settings as RNSettings } from 'react-native';

/** Store-screenshot records. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('ParentlogDemo') === 'on';
}
