import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePaint, useSides } from './style.ts';
import { Txt } from './Txt.tsx';

/** A page on top of the board. `foot` holds its one button and stays above the keyboard. */
export function Page({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const paint = usePaint();
  const sides = useSides();
  const { bottom } = useSafeAreaInsets();
  const frame = useRef<ComponentRef<typeof View>>(null);
  // Where the page starts on the screen, header included. Measured, because headers differ by phone and system.
  const [top, setTop] = useState(0);
  return (
    <View
      ref={frame}
      onLayout={() => frame.current?.measureInWindow((_x, y) => setTop(y))}
      style={{ flex: 1, backgroundColor: paint.floor }}
    >
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            sides,
            { paddingTop: 18, paddingBottom: foot === undefined ? bottom + 28 : 28, gap: 24 },
          ]}
        >
          {children}
        </ScrollView>
        {foot === undefined ? null : <Foot>{foot}</Foot>}
      </KeyboardAvoidingView>
    </View>
  );
}

export function Foot({ children }: { children: ReactNode }) {
  const paint = usePaint();
  const sides = useSides();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        sides,
        {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 10,
          paddingTop: 10,
          paddingBottom: Math.max(bottom, 10),
          backgroundColor: paint.floor,
          borderTopWidth: 1,
          borderTopColor: paint.line,
        },
      ]}
    >
      {children}
    </View>
  );
}

export function Part({
  head,
  hint,
  children,
}: {
  head: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 10 }}>
      <View>
        <Txt kind="head" accessibilityRole="header">
          {head}
        </Txt>
        {hint === undefined ? null : (
          <Txt kind="small" tone="dim">
            {hint}
          </Txt>
        )}
      </View>
      {children}
    </View>
  );
}
