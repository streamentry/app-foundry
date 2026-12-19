import { Platform, Settings } from 'react-native';
import { INITIAL, type ConverterState } from './state';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';
export type DemoShot = 'cooking' | 'weather' | 'road' | 'data' | 'settings';
const SHOTS: readonly DemoShot[] = ['cooking', 'weather', 'road', 'data', 'settings'];

/** The screenshot state from the iOS launch argument `-SwapscaleDemo <shot>`; null outside demo builds. */
export function demoShot(): DemoShot | null {
  if (!DEMO_ENABLED) return null;
  const arg: unknown = Platform.OS === 'ios' ? Settings.get('SwapscaleDemo') : process.env.EXPO_PUBLIC_DEMO_SHOT;
  return SHOTS.find((s) => s === arg) ?? null;
}

export function demoState(shot: DemoShot): ConverterState {
  const pairs = INITIAL.pairs;
  switch (shot) {
    case 'cooking': return { ...INITIAL, category: 'volume', entry: '1.5', pairs: { ...pairs, volume: { from: 'cupUS', to: 'ml' } } };
    case 'weather': return { ...INITIAL, category: 'temperature', entry: '72', pairs: { ...pairs, temperature: { from: 'f', to: 'c' } } };
    case 'road': return { ...INITIAL, category: 'fuel', entry: '6.4', pairs: { ...pairs, fuel: { from: 'l100km', to: 'mpgUS' } } };
    case 'data': return { ...INITIAL, category: 'data', entry: '256', pairs: { ...pairs, data: { from: 'gb', to: 'gib' } } };
    case 'settings': return { ...INITIAL, category: 'length', entry: '180', pairs: { ...pairs, length: { from: 'cm', to: 'ft' } } };
  }
}
