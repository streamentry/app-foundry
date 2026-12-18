import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { SKIP_REASON_LABEL, type ResultState, type TaskResult } from '../domain/index.ts';
import { IconButton } from './controls';
import { ResultControl } from './ResultControl';
import { fonts, MIN_TARGET, space, tabular, useSweepTheme, type SweepPalette } from './theme';
import { areaIcon, GlyphTile } from './visuals';

const BADGE: Readonly<Record<ResultState, { word: string; icon: IconName }>> = {
  pending: { word: 'Not marked', icon: 'todo' },
  done: { word: 'Done', icon: 'done' },
  skipped: { word: 'Skipped', icon: 'void' },
  issue: { word: 'Issue', icon: 'warning' },
};

const colorFor = (p: SweepPalette, s: ResultState): string => (s === 'done' ? p.done : s === 'issue' ? p.issue : s === 'skipped' ? p.void : p.muted);

function detailLine(r: TaskResult): string | null {
  if (r.state === 'skipped' && r.skipReason) return `${SKIP_REASON_LABEL[r.skipReason]}${r.note ? `: ${r.note}` : ''}`;
  if (r.state === 'issue') return r.note;
  return null;
}

/** Sticky area header with a pictogram, done count and an optional bulk "mark the rest done" control. */
export function AreaHeader({ name, done, total, pending, onMarkRest }: {
  name: string; done: number; total: number; pending: number; onMarkRest?: () => void;
}) {
  const { p } = useSweepTheme();
  return (
    <View style={[styles.area, { backgroundColor: p.canvas, borderBottomColor: p.rule }]}>
      <GlyphTile icon={areaIcon(name)} size={36} />
      <Text accessibilityRole="header" style={[styles.areaName, { color: p.ink }]} numberOfLines={1}>{name}</Text>
      <Text accessibilityLabel={`${done} of ${total} done`} style={[styles.count, tabular, { color: p.muted }]}>{done}/{total}</Text>
      {onMarkRest && pending > 0 ? (
        <IconButton icon="done" label={`Mark the rest of ${name} done`} onPress={onMarkRest} well={false} />
      ) : null}
    </View>
  );
}

/** A task in a visit: editable while the visit is open, a read-only badge once it is closed. */
export function TaskRow({ result, editable, onSelect }: { result: TaskResult; editable: boolean; onSelect: (s: Exclude<ResultState, 'pending'>) => void }) {
  const { p } = useSweepTheme();
  const detail = detailLine(result);
  const badge = BADGE[result.state];
  const color = colorFor(p, result.state);
  return (
    <View style={[styles.task, { borderBottomColor: p.rule }]}>
      <View style={styles.top}>
        <Text style={[styles.name, { color: p.ink }]}>{result.taskName}</Text>
        {!editable ? (
          <View accessible accessibilityLabel={`${badge.word}: ${result.taskName}`} style={styles.badge}>
            <Icon name={badge.icon} size={18} color={color} weight="bold" />
            <Text style={[styles.badgeText, { color }]}>{badge.word}</Text>
          </View>
        ) : null}
      </View>
      {detail ? <Text style={[styles.detail, { color: result.state === 'issue' ? p.issue : p.muted }]} numberOfLines={2}>{detail}</Text> : null}
      {editable ? <ResultControl state={result.state} onSelect={onSelect} taskName={result.taskName} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  areaName: { flex: 1, fontFamily: fonts.heading, fontSize: 18, fontWeight: '700' },
  count: { fontFamily: fonts.heading, fontSize: 16, fontWeight: '700' },
  task: { minHeight: 64, paddingVertical: space.m, gap: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: MIN_TARGET - 8 },
  name: { flex: 1, fontFamily: fonts.body, fontSize: 17, lineHeight: 23 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  badgeText: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700' },
  detail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
});
