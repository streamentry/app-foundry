import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SIZE, useColors, useSideways } from './look.ts';

const SIDE_COUNTER = 340;

/** The dark slab where the thumb works: across the foot, or at the end side when the phone lies down. */
export function Counter({ children }: { children: ReactNode }) {
  const colors = useColors();
  const sideways = useSideways();
  const { bottom, left, right } = useSafeAreaInsets();
  // It takes the room it needs. On a screen too small for that it scrolls, so that no key is ever out of reach.
  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      style={{
        backgroundColor: colors.counter,
        width: sideways ? SIDE_COUNTER + right : undefined,
        flexGrow: 0,
        flexShrink: 1,
      }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'flex-end',
        gap: 8,
        paddingTop: 10,
        paddingBottom: Math.max(10, bottom),
        paddingStart: 10 + (sideways ? 0 : left),
        paddingEnd: 10 + right,
      }}
    >
      {children}
    </ScrollView>
  );
}

/** Least height of the paper above a counter: the bar, and a line under it. */
export const LEAST_PAPER = 96;

/**
 * The ground of a page: paper, with everything on it rising with the keyboard on both systems. How far is measured from
 * where the page really begins.
 */
export function Ground({ children }: { children: ReactNode }) {
  const colors = useColors();
  const sideways = useSideways();
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  return (
    <View
      ref={frame}
      onLayout={() => frame.current?.measureInWindow((_x, y) => setTop(y))}
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={top}
        style={{ flex: 1, flexDirection: sideways ? 'row' : 'column' }}
      >
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Two actions side by side, the main one wider. They wrap when the text is large. */
export function Pair({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

/** Paper above, counter below. */
export function Page({
  counter,
  fixed,
  children,
}: {
  counter?: ReactNode;
  /** Stays in place above the part that scrolls: the block bar. */
  fixed?: ReactNode;
  children: ReactNode;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Ground>
      <View style={{ flex: 1, minHeight: LEAST_PAPER }}>
        {fixed}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{ paddingBottom: (counter ? 0 : bottom) + 28 }}
        >
          {children}
        </ScrollView>
      </View>
      {counter ? <Counter>{counter}</Counter> : null}
    </Ground>
  );
}

/** Text on the paper keeps its distance from the edge. Only the bar and rules run through. */
export function Inset({
  children,
  gap = 6,
  top = 0,
}: {
  children: ReactNode;
  gap?: number;
  top?: number;
}) {
  const { left, right } = useSafeAreaInsets();
  const sideways = useSideways();
  return (
    <View
      style={{
        width: '100%',
        maxWidth: SIZE.widest,
        paddingStart: SIZE.edge + left,
        paddingEnd: SIZE.edge + (sideways ? 0 : right),
        paddingTop: top,
        gap,
      }}
    >
      {children}
    </View>
  );
}

export function Rule({ heavy = false }: { heavy?: boolean }) {
  const colors = useColors();
  return (
    <View style={{ height: heavy ? 2 : 1, backgroundColor: heavy ? colors.ink : colors.rule }} />
  );
}
