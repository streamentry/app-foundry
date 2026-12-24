import { StyleSheet, Text as NativeText, useWindowDimensions, type TextProps } from 'react-native';
import { Icon } from '@foundry/icons';
import type { ComponentProps } from 'react';
import { figureGrowth, iconGrowth, textGrowth } from '../domain/growth.ts';
import { ledgerTitle, stamped } from './theme.ts';

/** Text that follows the phone's text size as far as its place in the hierarchy allows. */
export function Text({ style, ...text }: TextProps) {
  const size = StyleSheet.flatten(style)?.fontSize ?? 16;
  return <NativeText maxFontSizeMultiplier={textGrowth(size)} {...text} style={style} />;
}

/** A weight or a lot code, stamped in fixed width. */
export function Stamp({
  size,
  color,
  style,
  ...text
}: TextProps & { size: number; color: string }) {
  return (
    <NativeText
      maxFontSizeMultiplier={figureGrowth(size)}
      {...text}
      style={[{ color, fontSize: size }, stamped, style]}
    />
  );
}

/** A screen or section title in the ledger serif. */
export function Title({
  size = 28,
  color,
  style,
  ...text
}: TextProps & { size?: number; color: string }) {
  return (
    <NativeText
      accessibilityRole="header"
      maxFontSizeMultiplier={figureGrowth(size)}
      {...text}
      style={[{ color, fontSize: size }, ledgerTitle, style]}
    />
  );
}

/** An icon that sits in a line of text and grows with it. */
export function Glyph({ size = 18, ...icon }: ComponentProps<typeof Icon>) {
  const { fontScale } = useWindowDimensions();
  return <Icon {...icon} size={Math.round(size * iconGrowth(fontScale))} />;
}
