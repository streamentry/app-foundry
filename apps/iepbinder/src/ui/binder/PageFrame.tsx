import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, I18nManager, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../motion';
import { useBinderTheme } from '../theme';

const HOLE = 12;
const SLIDE_MS = 200;
const SLIDE_DISTANCE = 36;

/** Three faint punched holes in the page margin. Decorative, so hidden from screen readers. */
export function PunchHoles() {
  const { p } = useBinderTheme();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.holes}>
      {[0, 1, 2].map((i) => <View key={i} style={[styles.hole, { backgroundColor: p.canvas, borderColor: p.rule }]} />)}
    </View>
  );
}

/** Slides the page in from the tab side over 200 ms when the tab changes. With Reduce Motion the page swaps instantly. */
export function PageTurn({ id, children }: { id: string; children: ReactNode }) {
  const reduce = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) {
      x.setValue(0);
      opacity.setValue(1);
      return undefined;
    }
    x.setValue((I18nManager.isRTL ? 1 : -1) * SLIDE_DISTANCE);
    opacity.setValue(0.35);
    const run = Animated.parallel([
      Animated.timing(x, { toValue: 0, duration: SLIDE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: SLIDE_MS, useNativeDriver: true }),
    ]);
    run.start();
    return () => run.stop();
  }, [id, reduce, x, opacity]);
  return <Animated.View style={[styles.fill, { opacity, transform: [{ translateX: x }] }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  holes: { position: 'absolute', start: 5, top: 0, bottom: 0, justifyContent: 'space-evenly' },
  hole: { width: HOLE, height: HOLE, borderRadius: HOLE / 2, borderWidth: StyleSheet.hairlineWidth },
});
