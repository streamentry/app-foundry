import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEdges, useTint } from './look.ts';
import { Say } from './Say.tsx';

const HEADER = 44;
/** A page that scrolls, with room for one main button that stays at the foot, above the keyboard. */
export function Page({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const tint = useTint();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? top + HEADER : 0}
      style={{ flex: 1, backgroundColor: tint.ground }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={foot === undefined}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 + bottom, gap: 24 }}
      >
        {children}
      </ScrollView>
      {foot === undefined ? null : <Foot>{foot}</Foot>}
    </KeyboardAvoidingView>
  );
}
export function Foot({ children }: { children: ReactNode }) {
  const tint = useTint();
  const edges = useEdges();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={{
        ...edges,
        paddingTop: 10,
        paddingBottom: Math.max(12, bottom),
        borderTopWidth: 1,
        borderColor: tint.rule,
        backgroundColor: tint.ground,
      }}
    >
      {children}
    </View>
  );
}
/** Text and controls in the margin column; pictures go outside of it, edge to edge. */
export function Column({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  return <View style={{ ...useEdges(), gap }}>{children}</View>;
}
export function Part({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <Column>
      <View style={{ gap: 2 }}>
        <Say kind="name" accessibilityRole="header">
          {title}
        </Say>
        {note === undefined ? null : (
          <Say kind="small" tone="dim">
            {note}
          </Say>
        )}
      </View>
      {children}
    </Column>
  );
}
