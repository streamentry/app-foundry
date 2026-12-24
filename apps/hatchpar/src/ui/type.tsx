import { StyleSheet, Text as NativeText, useWindowDimensions, type TextProps } from 'react-native';
import { Icon } from '@foundry/icons';
import type { ComponentProps } from 'react';
import { figureGrowth, iconGrowth, textGrowth } from '../domain/growth.ts';
import { figure } from './theme.ts';

/** Text that follows the phone's text size as far as its place in the hierarchy allows. */
export function Text({ style, ...text }: TextProps) {
  return <NativeText maxFontSizeMultiplier={textGrowth(StyleSheet.flatten(style)?.fontSize ?? 16)} {...text} style={style} />;
}

/** A printed number or title. It follows the phone's text size up to a limit, so one figure never fills the screen. */
export function Figure({ size, color, style, ...text }: TextProps & { size: number; color: string }) {
  return <NativeText maxFontSizeMultiplier={figureGrowth(size)} {...text} style={[{ color, fontSize: size }, figure, style]} />;
}

/** An icon that sits in a line of text and grows with it. */
export function Glyph({ size = 16, ...icon }: ComponentProps<typeof Icon>) {
  const { fontScale } = useWindowDimensions();
  return <Icon {...icon} size={Math.round(size * iconGrowth(fontScale))} />;
}
