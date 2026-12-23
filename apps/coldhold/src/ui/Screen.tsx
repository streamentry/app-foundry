import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardFill } from './KeyboardFill';
import { COLUMN, sideMargin } from './layout.ts';
import { space, useHoldTheme, useShort } from './theme.ts';
import { useKeyboardVisible } from './useKeyboardVisible.ts';

/** `divided` draws a line above it, so what scrolls behind the footer does not read as part of it. */
function Footer({ children, divided }: { children: ReactNode; divided: boolean }) {
  const { p } = useHoldTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  return (
    <View style={[styles.footer, { paddingHorizontal: sideMargin(Math.max(insets.left, insets.right)), paddingBottom: Math.max(keyboard ? 0 : insets.bottom, space.m), backgroundColor: p.canvas, borderTopColor: p.rule, borderTopWidth: divided ? StyleSheet.hairlineWidth : 0 }]}>
      <View style={[styles.column, styles.footerRow]}>{children}</View>
    </View>
  );
}

/**
 * Scrolling screen with an optional pinned footer above the keyboard. `fill` stretches the content to the visible
 * height so a sheet can place its parts from top to bottom without a gap, and still scroll when text is large.
 * `headerless` is for a screen without a navigation bar: its content scrolls below the clock, not behind it.
 */
export function Screen({ children, footer, fill = false, headerless = false, testID }: { children: ReactNode; footer?: ReactNode; fill?: boolean; headerless?: boolean; testID?: string }) {
  const { p } = useHoldTheme();
  const insets = useSafeAreaInsets();
  const tight = useShort() && fill;
  return (
    <KeyboardFill style={{ backgroundColor: p.canvas }}>
      {headerless ? <View style={{ height: insets.top }} /> : null}
      <ScrollView
        testID={testID}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, fill && styles.fill, { paddingHorizontal: sideMargin(Math.max(insets.left, insets.right)), paddingBottom: footer ? space.m : space.xxl + insets.bottom }, tight && styles.tight]}
      >
        <View style={[styles.column, fill && styles.fill]}>{children}</View>
      </ScrollView>
      {footer ? <Footer divided={!fill}>{footer}</Footer> : null}
    </KeyboardFill>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingTop: space.m },
  fill: { flexGrow: 1 },
  /** On a short phone the height goes to the keys: lines in Burmese or Khmer are half as tall again as in English. */
  tight: { paddingTop: space.xs, paddingBottom: space.xs },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
  footer: { paddingTop: space.m },
  footerRow: { gap: space.s },
});
