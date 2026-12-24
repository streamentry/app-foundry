import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { dark, light, type Paint } from './palette.ts';

export const usePaint = (): Paint => (useColorScheme() === 'dark' ? dark : light);

/**
 * Dates, counts and headings are set like a price ticket: a heavy condensed face the platform already has, with
 * figures of equal width so a column of dates lines up. No font file is shipped.
 */
export const ticket: TextStyle = {
  fontFamily: Platform.select({
    ios: 'AvenirNextCondensed-Heavy',
    default: 'sans-serif-condensed',
  }),
  fontWeight: Platform.select({ ios: undefined, default: '700' }),
  fontVariant: ['tabular-nums'],
};
/** The lighter cut, for the words beside a figure. */
export const ticketWord: TextStyle = {
  fontFamily: Platform.select({
    ios: 'AvenirNextCondensed-DemiBold',
    default: 'sans-serif-condensed',
  }),
  fontWeight: Platform.select({ ios: undefined, default: '700' }),
};

/** Labels have the soft corners of a printed shelf label; stickers are round. */
export const CORNER = 10;
export const TARGET = 48;

/** Side padding that keeps content clear of the notch in landscape. */
export const sides = (inset: { readonly left: number; readonly right: number }) => ({
  paddingLeft: 16 + inset.left,
  paddingRight: 16 + inset.right,
});
