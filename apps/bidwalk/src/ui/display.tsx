import { useEffect, useRef, useState } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { STATUS_LABELS, type AllowanceState, type Figure, type Status } from '../domain/index.ts';
import { useReduceMotion } from './motion';
import { ALLOWANCE_ICON, allowanceColor, fonts, space, STATUS_ICON, statusColor, tabular, useWalkTheme } from './theme';

/** Status as a symbol and a word; the colour only supports them. */
export function StatusTag({ status }: { status: Status }) {
  const { p } = useWalkTheme();
  const c = statusColor(p, status);
  return (
    <View accessible accessibilityLabel={`Status: ${STATUS_LABELS[status].toLowerCase()}`} style={[styles.tag, { borderColor: c }]}>
      <Icon name={STATUS_ICON[status]} size={14} color={c} weight="bold" />
      <Text style={[styles.tagText, { color: c }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

/** A room-type pictogram in a soft disc. */
export function RoomGlyph({ icon, size = 44 }: { icon: IconName; size?: number }) {
  const { p } = useWalkTheme();
  return (
    <View style={[styles.glyph, { width: size, height: size, borderRadius: size / 2, backgroundColor: p.well }]}>
      <Icon name={icon} size={Math.round(size * 0.5)} color={p.accent} />
    </View>
  );
}

/**
 * An 8pt gauge bar with its state in words below it. The fill grows over 200ms when the value changes (instant with
 * reduced motion) using a native-driver scale, so it never touches layout.
 */
export function Gauge({ fraction, state, label }: { fraction: number; state: AllowanceState; label: string }) {
  const { p } = useWalkTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const anim = useRef(new Animated.Value(fraction)).current;
  useEffect(() => {
    if (reduce) { anim.setValue(fraction); return; }
    Animated.timing(anim, { toValue: fraction, duration: 200, useNativeDriver: true }).start();
  }, [anim, fraction, reduce]);
  const c = allowanceColor(p, state);
  const dir = I18nManager.isRTL ? -1 : 1;
  const shift = anim.interpolate({ inputRange: [0, 1], outputRange: [(-width / 2) * dir, 0] });
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100), text: label }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.track, { backgroundColor: p.well }]}>
        <Animated.View style={[styles.fill, { width, backgroundColor: c, transform: [{ translateX: shift }, { scaleX: anim }] }]} />
      </View>
      <View style={styles.gaugeLabelRow}>
        <Icon name={ALLOWANCE_ICON[state]} size={15} color={c} weight="semibold" />
        <Text style={[styles.gaugeLabel, { color: state === 'over' ? p.over : p.ink }]}>{label}</Text>
      </View>
    </View>
  );
}

const SEGMENTS = 14;

/** A ring of segments: how many of the bid's rooms are priced. Built from Views only. */
export function RoomRing({ priced, total, size = 64 }: { priced: number; total: number; size?: number }) {
  const { p } = useWalkTheme();
  const filled = total === 0 ? 0 : Math.max(priced > 0 ? 1 : 0, Math.round((priced / total) * SEGMENTS));
  const complete = total > 0 && priced === total;
  const len = Math.max(8, Math.round(size * 0.2));
  const radius = size / 2 - len / 2 - 1;
  const label = total === 0 ? 'No rooms yet' : `${priced} of ${total} rooms priced`;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: Math.max(total, 1), now: priced, text: label }} style={{ width: size, height: size }}>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute', start: size / 2 - 2, top: size / 2 - len / 2, width: 4, height: len, borderRadius: 2,
            backgroundColor: i < filled ? (complete ? p.within : p.accent) : p.rule,
            transform: [{ rotate: `${(i * 360) / SEGMENTS}deg` }, { translateY: -radius }],
          }}
        />
      ))}
      <View style={[StyleSheet.absoluteFill, styles.ringCenter]}>
        <Text style={[styles.ringValue, tabular, { color: p.ink, fontSize: Math.round(size * 0.27) }]}>{total === 0 ? '0' : `${priced}/${total}`}</Text>
      </View>
    </View>
  );
}

/** One figure of the totals. Tap it to see the formula and the numbers that went into it. */
export function FigureRow({ figure, amount, emphasis = false }: { figure: Figure; amount: string; emphasis?: boolean }) {
  const { p } = useWalkTheme();
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${figure.label} ${amount}`}
      accessibilityHint={open ? 'Hides the formula' : 'Shows the formula'}
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen((v) => !v)}
      style={[styles.figure, { borderBottomColor: p.rule }]}
    >
      <View style={styles.figureTop}>
        <Text style={[emphasis ? styles.figureLabelBig : styles.figureLabel, { color: p.ink }]}>{figure.label}</Text>
        <Text style={[emphasis ? styles.figureAmountBig : styles.figureAmount, tabular, { color: p.ink }]}>{amount}</Text>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={p.muted} />
      </View>
      {open ? <Text style={[styles.formula, tabular, { color: p.muted }]}>{figure.formula}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  tagText: { fontFamily: fonts.label, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  glyph: { alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  gaugeLabelRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xs, marginTop: space.xs },
  gaugeLabel: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 19, ...tabular },
  ringCenter: { alignItems: 'center', justifyContent: 'center' },
  ringValue: { fontFamily: fonts.serif, fontWeight: '700' },
  figure: { paddingVertical: space.m, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 48, justifyContent: 'center' },
  figureTop: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  figureLabel: { flex: 1, fontFamily: fonts.body, fontSize: 16 },
  figureLabelBig: { flex: 1, fontFamily: fonts.serif, fontSize: 20, fontWeight: '700' },
  figureAmount: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  figureAmountBig: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '700' },
  formula: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.xs },
});
