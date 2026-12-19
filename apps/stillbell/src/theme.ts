import { Platform, useColorScheme } from 'react-native';
import { dark, light, type Tone } from './palette';

export { dark, light, type Tone };

export function useTone(): Tone {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Headings: a warm serif, like a printed book of sittings. */
export const display = Platform.select({ ios: 'Georgia', android: 'serif', default: undefined });
export const ui = Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: undefined });
export const numeric = { fontFamily: ui, fontVariant: ['lining-nums' as const, 'tabular-nums' as const] };
