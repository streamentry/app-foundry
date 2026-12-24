import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEdges, useInk } from './look.ts';

const HEADER = Platform.select({ ios: 44, default: 56 });

/** A pushed page: bands on felt, and at the foot the one thing to do. The foot rises with the keyboard. */
export function Page({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const ink = useInk();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={top + HEADER}
      style={{ flex: 1, backgroundColor: ink.felt }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ paddingTop: 8, paddingBottom: foot ? 24 : bottom + 24, gap: 14 }}
      >
        {children}
      </ScrollView>
      {foot ? <Foot>{foot}</Foot> : null}
    </KeyboardAvoidingView>
  );
}

export function Foot({ children }: { children: ReactNode }) {
  const ink = useInk();
  const edges = useEdges();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        edges,
        {
          paddingTop: 12,
          paddingBottom: Math.max(12, bottom),
          gap: 10,
          backgroundColor: ink.felt,
          borderTopWidth: 1,
          borderTopColor: ink.rule,
        },
      ]}
    >
      {children}
    </View>
  );
}

/** Text that stands on the felt between two bands. */
export function Aside({ children }: { children: ReactNode }) {
  return <View style={[useEdges(), { gap: 6 }]}>{children}</View>;
}
