import { Platform } from 'react-native';

export { dark, light, type Ink } from './palette';

export const digitFont = Platform.select({ ios: 'Georgia', android: 'serif', default: undefined });

/** Digit style: Georgia's default figures are old-style (3, 4, 5, 7, 9 drop below the line); a grid needs lining, tabular figures. */
export const digitText = { fontFamily: digitFont, fontVariant: ['lining-nums' as const, 'tabular-nums' as const] };
