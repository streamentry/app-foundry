import { Platform, useColorScheme } from 'react-native';
import { dark, light, type Tone } from './palette';

export { dark, light, type Tone };

export function useTone(): Tone {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Headings and figures: a clean humanist sans with aligned digits so columns of money read straight. */
export const display = Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: undefined });
export const numeric = { fontFamily: display, fontVariant: ['lining-nums' as const, 'tabular-nums' as const] };
