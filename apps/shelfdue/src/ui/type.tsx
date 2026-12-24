import { StyleSheet, Text as NativeText, useWindowDimensions, type TextProps } from 'react-native';
import { Icon } from '@foundry/icons';
import type { ComponentProps } from 'react';
import { figureGrowth, iconGrowth, textGrowth } from '../domain/growth.ts';
import { ticket, ticketWord } from './theme.ts';

/** Text that follows the phone's text size as far as its place in the hierarchy allows. */
export function Text({ style, ...text }: TextProps) {
  const size = StyleSheet.flatten(style)?.fontSize ?? 16;
  return <NativeText maxFontSizeMultiplier={textGrowth(size)} {...text} style={style} />;
}

/** A date, a count or an amount, in the ticket face. */
export function Figure({
  size,
  color,
  style,
  ...text
}: TextProps & { size: number; color: string }) {
  return (
    <NativeText
      maxFontSizeMultiplier={figureGrowth(size)}
      {...text}
      style={[{ color, fontSize: size, lineHeight: Math.round(size * 1.08) }, ticket, style]}
    />
  );
}

/** A screen or section heading in the ticket face. */
export function Head({
  size = 30,
  color,
  style,
  ...text
}: TextProps & { size?: number; color: string }) {
  return (
    <NativeText
      accessibilityRole="header"
      maxFontSizeMultiplier={figureGrowth(size)}
      {...text}
      style={[{ color, fontSize: size }, ticket, style]}
    />
  );
}

/** Words set beside a figure: the month under a day, the unit after a count. */
export function Word({
  size = 15,
  color,
  style,
  ...text
}: TextProps & { size?: number; color: string }) {
  return (
    <NativeText
      maxFontSizeMultiplier={textGrowth(size)}
      {...text}
      style={[{ color, fontSize: size, letterSpacing: 0.4 }, ticketWord, style]}
    />
  );
}

/** An icon that sits in a line of text and grows with it. */
export function Glyph({ size = 18, ...icon }: ComponentProps<typeof Icon>) {
  const { fontScale } = useWindowDimensions();
  return <Icon {...icon} size={Math.round(size * iconGrowth(fontScale))} />;
}
