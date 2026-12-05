import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { STATUS_LABELS, type Status } from '../domain/index.ts';
import { useReduceMotion } from './motion';
import { fonts, MIN_TARGET, space, statusColor, tabular, useSlipTheme } from './theme';

/** A status stamp. The word is always printed; on a status change it lands with a 140ms scale (instant with reduced motion). */
export function StatusStamp({ status, large = false }: { status: Status; large?: boolean }) {
  const { p } = useSlipTheme();
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(status);
  useEffect(() => {
    if (previous.current === status) return;
    previous.current = status;
    if (reduce) { scale.setValue(1); return; }
    scale.setValue(1.3);
    Animated.timing(scale, { toValue: 1, duration: 140, useNativeDriver: true }).start();
  }, [status, reduce, scale]);
  const c = statusColor(p, status);
  return (
    <Animated.View
      accessible
      accessibilityLabel={`Status: ${STATUS_LABELS[status].toLowerCase()}`}
      style={[styles.stamp, large ? styles.stampLarge : null, { borderColor: c, transform: [{ scale }, { rotate: '-3deg' }] }]}
    >
      <Text style={[styles.stampText, large ? styles.stampTextLarge : null, { color: c }]}>{STATUS_LABELS[status]}</Text>
    </Animated.View>
  );
}

const TEETH = 60;

/** The torn bottom edge of a carbon-copy slip: a row of small triangles in the slip's paper colour. */
function TornEdge({ color }: { color: string }) {
  return (
    <View style={styles.torn} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: TEETH }, (_, i) => (
        <View key={i} style={[styles.tooth, { borderTopColor: color }]} />
      ))}
    </View>
  );
}

/** A slip of paper with a torn bottom edge. Pressable when `onPress` is given. */
export function Slip({ children, onPress, accessibilityLabel, accessibilityHint, dim = false }: {
  children: ReactNode; onPress?: () => void; accessibilityLabel?: string; accessibilityHint?: string; dim?: boolean;
}) {
  const { p } = useSlipTheme();
  const body = (
    <View style={[styles.slip, { backgroundColor: p.panel, borderColor: p.rule, opacity: dim ? 0.82 : 1 }]}>
      {children}
    </View>
  );
  const inner = <>{body}<TornEdge color={p.panel} /></>;
  if (!onPress) return <View style={styles.slipWrap}>{inner}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.slipWrap, { opacity: pressed ? 0.85 : 1 }]}
    >
      {inner}
    </Pressable>
  );
}

/** A typewriter-face amount. It shrinks to fit instead of truncating. */
export function Amount({ text, size = 17, color, style }: { text: string; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const { p } = useSlipTheme();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      style={[styles.amount, tabular, { fontSize: size, color: color ?? p.ink }, style]}
    >
      {text}
    </Text>
  );
}

export function Row({ label, value, strong = false, muted = false }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  const { p } = useSlipTheme();
  const color = muted ? p.muted : p.ink;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.rowLabel, { color, fontWeight: strong ? '800' : '500' }]}>{label}</Text>
      <Amount text={value} color={color} size={strong ? 19 : 16} style={{ fontWeight: strong ? '800' : '500' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 2, paddingHorizontal: space.s, paddingVertical: 2 },
  stampLarge: { borderWidth: 3, paddingHorizontal: space.m, paddingVertical: 4 },
  stampText: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '800', letterSpacing: 2 },
  stampTextLarge: { fontSize: 20, letterSpacing: 3 },
  slipWrap: { marginBottom: space.l },
  slip: { borderWidth: 1, borderBottomWidth: 0, borderTopStartRadius: 2, borderTopEndRadius: 2, padding: space.l },
  torn: { flexDirection: 'row', height: 7, overflow: 'hidden' },
  tooth: { width: 0, height: 0, borderStartWidth: 6, borderEndWidth: 6, borderTopWidth: 7, borderStartColor: 'transparent', borderEndColor: 'transparent' },
  amount: { fontFamily: fonts.mono, fontWeight: '700' },
  row: { minHeight: MIN_TARGET - 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
  rowLabel: { flex: 1, fontFamily: fonts.body, fontSize: 16 },
});
