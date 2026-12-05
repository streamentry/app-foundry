/**
 * Chart-specific pieces: title block with a graduated latitude-scale rule, neatline panels,
 * filled status tags, ledger rows with dotted leaders, and italic "sounding" figures.
 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { fonts, MIN_TARGET, soundingText, space, toneColor, useChartTheme, type Tone } from './theme';

const SCALE_SEGMENTS = 18;

/** Alternating ink/paper blocks, like the latitude scale on a chart's border. Decorative. */
export function ScaleBar() {
  const { p } = useChartTheme();
  return (
    <View style={[styles.scale, { borderColor: p.ink }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: SCALE_SEGMENTS }, (_, i) => (
        <View key={i} style={[styles.scaleCell, { backgroundColor: i % 2 === 0 ? p.ink : 'transparent' }]} />
      ))}
    </View>
  );
}

/** A small compass rose with the north point picked out. Decorative, used once per screen at most. */
export function CompassMark({ size = 40 }: { size?: number }) {
  const { p } = useChartTheme();
  const needle = size * 0.42;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.compass, { width: size, height: size, borderRadius: size / 2, borderColor: p.ink }]}
    >
      <View style={[styles.needle, { borderBottomColor: p.overdue, borderLeftWidth: size * 0.12, borderRightWidth: size * 0.12, borderBottomWidth: needle, top: size / 2 - needle }]} />
      <View style={[styles.needle, { borderTopColor: p.ink, borderLeftWidth: size * 0.12, borderRightWidth: size * 0.12, borderTopWidth: needle, top: size / 2, borderBottomWidth: 0 }]} />
      <View style={[styles.hub, { backgroundColor: p.paper, borderColor: p.ink }]} />
    </View>
  );
}

export function ChartHeader({ kicker, title, note, right, icon }: { kicker: string; title: string; note?: string; right?: ReactNode; icon?: IconName }) {
  const { p } = useChartTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <View style={styles.kickerRow}>
            {icon ? <Icon name={icon} size={16} color={p.accent} weight="semibold" /> : null}
            <Text style={[styles.kicker, { color: p.accent }]}>{kicker}</Text>
          </View>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <ScaleBar />
    </View>
  );
}

/** A double-ruled panel: heavy outer neatline, fine inner line. */
export function Neatline({ children, tint = false }: { children: ReactNode; tint?: boolean }) {
  const { p } = useChartTheme();
  return (
    <View style={[styles.neat, { borderColor: p.ink, backgroundColor: tint ? p.depth : p.paper }]}>
      <View style={[styles.neatInner, { borderColor: p.ink }]}>{children}</View>
    </View>
  );
}

const TONE_ICON: Readonly<Record<Tone, IconName>> = { overdue: 'overdue', soon: 'soon', ahead: 'ok', none: 'info' };

export function StatusTag({ word, tone }: { word: string; tone: Tone }) {
  const { p } = useChartTheme();
  return (
    <View style={[styles.tag, { backgroundColor: toneColor(p, tone) }]}>
      <Icon name={TONE_ICON[tone]} size={12} color={p.onStatus} weight="bold" />
      <Text style={[styles.tagText, { color: p.onStatus }]}>{word}</Text>
    </View>
  );
}

/** Italic chart-sounding figure with a small unit and caption. */
export function Sounding({ value, unit, caption, tone }: { value: string; unit?: string; caption?: string; tone?: Tone }) {
  const { p } = useChartTheme();
  const color = tone ? toneColor(p, tone) : p.ink;
  return (
    <View>
      <Text style={[styles.sounding, { color }]}>
        {value}
        {unit ? <Text style={[styles.unit, { color: p.muted }]}>{` ${unit}`}</Text> : null}
      </Text>
      {caption ? <Text style={[styles.caption, { color: p.muted }]}>{caption}</Text> : null}
    </View>
  );
}

export interface LedgerRowProps {
  title: string;
  value: string;
  tag: { word: string; tone: Tone };
  detail?: string;
  a11yLabel: string;
  hint?: string;
  onPress?: () => void;
}

/** One ledger line: name … dotted leader … figure, with the status word beneath. */
export function LedgerRow({ title, value, tag, detail, a11yLabel, hint, onPress }: LedgerRowProps) {
  const { p } = useChartTheme();
  const tone = toneColor(p, tag.tone);
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={a11yLabel}
      accessibilityHint={hint}
      accessible
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.depth : 'transparent' }]}
    >
      <View style={[styles.rowMark, { backgroundColor: tone }]} />
      <View style={styles.flex}>
        <View style={styles.rowLine}>
          <Text style={[styles.rowTitle, { color: p.ink }]}>{title}</Text>
          <Text numberOfLines={1} ellipsizeMode="clip" style={[styles.leader, { color: p.rule }]}>
            {' · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · ·'}
          </Text>
          <Text style={[styles.rowValue, { color: tone }]}>{value}</Text>
        </View>
        <View style={styles.rowFoot}>
          <StatusTag word={tag.word} tone={tag.tone} />
          {detail ? <Text style={[styles.rowDetail, { color: p.muted }]}>{detail}</Text> : null}
        </View>
      </View>
      {onPress ? <Icon name="chevronRight" size={16} color={p.muted} weight="semibold" style={styles.rowChevron} /> : null}
    </Pressable>
  );
}

export interface TabsProps<T extends string> {
  value: T;
  options: readonly { key: T; label: string; count?: number; icon?: IconName }[];
  onChange: (v: T) => void;
}

export function Tabs<T extends string>({ value, options, onChange }: TabsProps<T>) {
  const { p } = useChartTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.tabs, { borderColor: p.ink }]}>
      {options.map((o, i) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.count !== undefined ? `${o.label}, ${o.count}` : o.label}
            onPress={() => onChange(o.key)}
            style={[styles.tab, { backgroundColor: on ? p.ink : p.paper, borderLeftWidth: i === 0 ? 0 : 1, borderLeftColor: p.ink }]}
          >
            {o.icon ? <Icon name={o.icon} size={18} color={on ? p.canvas : p.ink} weight="semibold" /> : null}
            <Text style={[styles.tabText, { color: on ? p.canvas : p.ink }]}>{o.label}</Text>
            {o.count !== undefined ? <Text style={[styles.tabCount, { color: on ? p.canvas : p.muted }]}>{o.count}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scale: { flexDirection: 'row', height: 7, borderWidth: 1, marginTop: space.l },
  scaleCell: { flex: 1 },
  compass: { borderWidth: 1.5, alignItems: 'center' },
  needle: { position: 'absolute', width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  hub: { position: 'absolute', top: '50%', marginTop: -3, width: 6, height: 6, borderRadius: 3, borderWidth: 1 },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.xs },
  kicker: { fontFamily: fonts.title, fontSize: 13, fontWeight: '700', letterSpacing: 2.2, flexShrink: 1 },
  title: { fontFamily: fonts.title, fontSize: 32, lineHeight: 38, fontWeight: '700' },
  note: { fontSize: 16, lineHeight: 22, marginTop: space.s },
  neat: { borderWidth: 2, padding: 3, marginBottom: space.l },
  neatInner: { borderWidth: StyleSheet.hairlineWidth, padding: space.l },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  tagText: { fontFamily: fonts.title, fontSize: 11, fontWeight: '700', letterSpacing: 1.4 },
  sounding: { ...soundingText, fontSize: 40, lineHeight: 48, fontWeight: '600' },
  unit: { fontSize: 17, fontStyle: 'italic' },
  caption: { fontSize: 14, lineHeight: 19 },
  row: { flexDirection: 'row', minHeight: MIN_TARGET + 24, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.m, gap: space.m },
  rowChevron: { alignSelf: 'center' },
  rowMark: { width: 3 },
  rowLine: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  rowTitle: { fontSize: 17, fontWeight: '600', flexShrink: 1 },
  leader: { flex: 1, fontSize: 14, minWidth: 12 },
  rowValue: { ...soundingText, fontSize: 17, fontWeight: '600', flexShrink: 0 },
  rowFoot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s, marginTop: space.s },
  rowDetail: { fontSize: 14, lineHeight: 19, flexShrink: 1 },
  tabs: { flexDirection: 'row', borderWidth: 2, marginBottom: space.l },
  tab: { flex: 1, minHeight: MIN_TARGET + 4, gap: 2, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs, paddingHorizontal: space.xs },
  tabText: { fontFamily: fonts.title, fontSize: 14, fontWeight: '700', letterSpacing: 0.8, textAlign: 'center' },
  tabCount: { ...soundingText, fontSize: 13 },
});
