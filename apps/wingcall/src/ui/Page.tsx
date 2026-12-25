import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInk, useSides } from './look.ts';
import { Say } from './Say.tsx';

const BAR = Platform.select({ ios: 44, default: 56 });

/** A page that scrolls, with its tools at the foot. The foot rises with the keyboard. */
export function Page({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const ink = useInk();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={top + BAR}
      style={{ flex: 1, backgroundColor: ink.page }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          useSides(),
          { paddingTop: 12, paddingBottom: 28 + (foot ? 0 : bottom), gap: 22 },
        ]}
      >
        {children}
      </ScrollView>
      {foot ? <Foot>{foot}</Foot> : null}
    </KeyboardAvoidingView>
  );
}

export function Foot({ children }: { children: ReactNode }) {
  const ink = useInk();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        useSides(),
        {
          paddingTop: 10,
          paddingBottom: Math.max(bottom, 10),
          gap: 10,
          borderTopWidth: 1,
          borderTopColor: ink.line,
          backgroundColor: ink.page,
        },
      ]}
    >
      {children}
    </View>
  );
}

/** A part of a page under its own small heading. */
export function Part({
  title,
  note,
  children,
}: {
  title?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      {title ? (
        <Say as="head" accessibilityRole="header">
          {title}
        </Say>
      ) : null}
      {note ? (
        <Say as="small" shade="pencil">
          {note}
        </Say>
      ) : null}
      {children}
    </View>
  );
}
