import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MARGIN, PAGE_WIDTH, useMargins, usePalette } from './theme.ts';

/** The sheet every screen is printed on. */
export function Sheet({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: p.paper }}>
      <View style={{ flex: 1, width: '100%', maxWidth: PAGE_WIDTH }}>{children}</View>
    </View>
  );
}

/** The bar of the native stack, for working out how much of a page the keyboard covers. */
export const HEADER = Platform.select({ ios: 44, default: 56 });

/** A sheet that scrolls, for forms. iOS insets the scroll view itself; on Android the page gives way to the keyboard. */
export function ScrollSheet({ children }: { children: ReactNode }) {
  const margins = useMargins();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Sheet>
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        keyboardVerticalOffset={top + HEADER}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{
            ...margins,
            paddingTop: MARGIN,
            paddingBottom: bottom + 32,
            gap: 24,
          }}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Sheet>
  );
}

/** The tear line between two stubs. Drawn as the top of a clipped dashed box: a single dashed edge is not drawn on iOS. */
export function Perforation() {
  const p = usePalette();
  return (
    <View accessible={false} style={{ height: 2, overflow: 'hidden' }}>
      <View
        style={{
          height: 8,
          borderWidth: 2,
          borderStyle: 'dashed',
          borderColor: p.rule,
          marginHorizontal: -2,
        }}
      />
    </View>
  );
}

/** A solid form line. */
export function Rule() {
  const p = usePalette();
  return <View style={{ height: 1, backgroundColor: p.rule }} />;
}
