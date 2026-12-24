import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { dark, light, type Paint } from './palette.ts';

export const usePaint = (): Paint => (useColorScheme() === 'dark' ? dark : light);

/**
 * Weights and lot codes are set like a scale readout or a stamped crate label: fixed width, so columns of
 * numbers line up and a code reads the same on screen as on the crate. No font file is shipped.
 */
export const stamped: TextStyle = {
  fontFamily: Platform.select({ ios: 'Menlo-Bold', default: 'monospace' }),
  fontWeight: Platform.select({ ios: undefined, default: '700' }),
  fontVariant: ['tabular-nums'],
};
/** Titles in the platform's book serif, like the heading of a farm ledger. */
export const ledgerTitle: TextStyle = {
  fontFamily: Platform.select({ ios: 'Georgia-Bold', default: 'serif' }),
  fontWeight: Platform.select({ ios: undefined, default: '700' }),
};

/** Corners are nearly square, like cut card and timber; only the punched hole of a tag is round. */
export const CORNER = 6;
export const TARGET = 48;

/** Side padding that keeps content clear of the notch in landscape. */
export const sides = (inset: { readonly left: number; readonly right: number }) => ({
  paddingLeft: 16 + inset.left,
  paddingRight: 16 + inset.right,
});
