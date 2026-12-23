import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps } from 'react-native';
import { lineStyle } from './tallScript.ts';

/**
 * How far text follows the system size. Body text grows to more than twice its size; type that is already large grows
 * less, as in iOS itself, because a title or a temperature broken in the middle is harder to read, not easier.
 */
const GROWTH: readonly (readonly [fromSize: number, max: number])[] = [[30, 1.3], [20, 1.6], [0, 2.2]];

function growth(size: number | undefined): { maxFontSizeMultiplier?: number } {
  const step = size === undefined ? undefined : GROWTH.find(([from]) => size >= from);
  return step ? { maxFontSizeMultiplier: step[1] } : {};
}

/** The app's text: use this instead of the one from react-native. A nested Text without a size follows its parent. */
export function Text(props: TextProps) {
  const style = StyleSheet.flatten(props.style) ?? undefined;
  return <NativeText {...growth(style?.fontSize)} {...props} style={lineStyle(style, props.children)} />;
}

export type InputRef = ComponentRef<typeof NativeTextInput>;

export function TextInput(props: TextInputProps & { ref?: Ref<InputRef> }) {
  return <NativeTextInput {...growth(StyleSheet.flatten(props.style)?.fontSize)} {...props} />;
}
