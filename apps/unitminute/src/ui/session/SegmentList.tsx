import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Segment } from '../../domain/index.ts';
import { IconButton } from '../components';
import { count } from '../format';
import { space, tabular, useUnitTheme } from '../theme';

const clock = (iso: string): string => {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
};

/** Each stretch of time with its start and stop. A finished session can edit a timed segment's minutes. */
export function SegmentList({ segments, canEdit, onEdit }: { segments: readonly Segment[]; canEdit: boolean; onEdit: (segment: Segment) => void }) {
  const { p } = useUnitTheme();
  return (
    <View>
      {segments.map((s) => {
        const range = s.timed ? `${clock(s.startedAt)} – ${s.stoppedAt ? clock(s.stoppedAt) : 'now'}` : clock(s.startedAt);
        const minutes = s.timed ? `${count(s.minutes)} min` : 'Untimed';
        return (
          <View key={s.id} accessible accessibilityLabel={`${s.code}, ${range}, ${minutes}${s.overrun ? ', ran over 12 hours, edit the minutes' : ''}`} style={[styles.row, { borderBottomColor: p.rule }]}>
            <Icon name={s.timed ? 'timer' : 'done'} size={20} color={s.overrun ? p.denied : p.accent} />
            <View style={styles.text}>
              <Text style={[styles.code, { color: p.ink }]}>{s.code}</Text>
              <Text style={[styles.range, tabular, { color: p.muted }]}>{range}</Text>
              {s.overrun ? (
                <View style={styles.warn}>
                  <Icon name="warning" size={14} color={p.denied} />
                  <Text style={[styles.range, { color: p.denied }]}>Over 12 hours. Edit the minutes.</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.minutes, tabular, { color: p.ink }]}>{minutes}</Text>
            {canEdit && s.timed ? <IconButton icon="edit" label={`Edit minutes for ${s.code}`} onPress={() => onEdit(s)} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  text: { flex: 1 },
  code: { fontSize: 16, fontWeight: '700' },
  range: { fontSize: 14, lineHeight: 19 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  minutes: { fontSize: 15, fontWeight: '600', textAlign: 'auto' },
});
