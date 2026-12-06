import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatDayHeading, type Entry, type Settings } from '../../domain/index.ts';
import { useReduceMotion } from '../motion';
import { KIND_ICON, describeEntry, entryStatus, timeText } from '../status';
import { space, tabular, useLogTheme } from '../theme';

const SPINE = 2;
const NODE = 14;
const SPINE_COLUMN = 30;

/** The vertical day spine: a 2pt rule with a 14pt node. Placed a third of the way in, and it flips with the layout direction. */
function Spine({ color, hollow, node = true }: { color: string; hollow?: boolean; node?: boolean }) {
  const { p } = useLogTheme();
  return (
    <View style={styles.spineColumn} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[styles.spineLine, { backgroundColor: p.rule }]} />
      {node ? (
        <View style={[styles.node, { backgroundColor: hollow ? p.canvas : color, borderColor: color }]} />
      ) : null}
    </View>
  );
}

/** A day heading on the spine. */
export function DayHeading({ dayKey }: { dayKey: string }) {
  const { p } = useLogTheme();
  return (
    <View style={styles.row}>
      <View style={styles.timeColumn} />
      <Spine color={p.rule} node={false} />
      <View style={styles.contentColumn}>
        <Text accessibilityRole="header" style={[styles.heading, { color: p.muted }]}>{formatDayHeading(dayKey)}</Text>
      </View>
    </View>
  );
}

/** One entry as a borderless text block on the spine. A fresh entry drops in with a 160 ms fade and slide. */
export function TimelineRow({ entry, settings, fresh, onPress }: { entry: Entry; settings: Settings; fresh: boolean; onPress: () => void }) {
  const { p } = useLogTheme();
  const reduce = useReduceMotion();
  const drop = useRef(new Animated.Value(fresh && !reduce ? 0 : 1)).current;
  useEffect(() => {
    if (fresh && !reduce) Animated.timing(drop, { toValue: 1, duration: 160, useNativeDriver: true }).start();
  }, [fresh, reduce, drop]);

  const status = entryStatus(entry);
  const { title, sub } = describeEntry(entry, settings);
  const withdrawn = entry.withdrawn !== null;
  const nodeColor = status ? p[status.color] : p.accent;
  const label = [timeText(entry), entry.kind, title, status?.label, entry.revisions.length > 0 ? 'revised' : null].filter(Boolean).join(', ');
  return (
    <Animated.View style={{ opacity: drop, transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] }}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens the entry"
        onPress={onPress} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
      >
        <View style={styles.timeColumn}>
          <Text style={[styles.time, tabular, { color: p.muted }]}>{timeText(entry)}</Text>
        </View>
        <Spine color={nodeColor} hollow={withdrawn} />
        <View style={styles.contentColumn}>
          <View style={styles.titleRow}>
            <Icon name={KIND_ICON[entry.kind]} size={18} color={p.accent} />
            <Text numberOfLines={2} style={[styles.title, { color: withdrawn ? p.muted : p.ink }, withdrawn ? styles.struck : null]}>{title}</Text>
          </View>
          {status ? (
            <View style={styles.statusRow}>
              <Icon name={status.icon} size={16} color={p[status.color]} weight="semibold" />
              <Text style={[styles.status, { color: p[status.color] }]}>{status.label}</Text>
              {entry.revisions.length > 0 ? (
                <>
                  <Icon name="history" size={14} color={p.revised} />
                  <Text style={[styles.status, { color: p.revised }]}>Revised</Text>
                </>
              ) : null}
            </View>
          ) : entry.revisions.length > 0 ? (
            <View style={styles.statusRow}>
              <Icon name="history" size={14} color={p.revised} />
              <Text style={[styles.status, { color: p.revised }]}>Revised</Text>
            </View>
          ) : null}
          {sub ? <Text numberOfLines={1} style={[styles.sub, { color: p.muted }]}>{sub}</Text> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 56, alignItems: 'stretch' },
  timeColumn: { flex: 1, alignItems: 'flex-end', paddingTop: space.m + 1, paddingEnd: space.s },
  contentColumn: { flex: 2, paddingTop: space.m - 2, paddingBottom: space.m, paddingStart: space.s, gap: 3 },
  spineColumn: { width: SPINE_COLUMN, alignItems: 'center' },
  spineLine: { position: 'absolute', top: 0, bottom: 0, width: SPINE },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 2, marginTop: space.m + 2 },
  time: { fontSize: 15 },
  heading: { fontSize: 15, fontWeight: '500', paddingTop: space.m },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s },
  title: { flex: 1, fontSize: 17, lineHeight: 22 },
  struck: { textDecorationLine: 'line-through' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  status: { fontSize: 15, fontWeight: '500' },
  sub: { fontSize: 15 },
});
