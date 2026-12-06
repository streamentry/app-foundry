import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatDateTime, offsetAfterRevision, type Entry, type Settings } from '../../domain/index.ts';
import { fieldLabel, fieldValueText } from '../changeText';
import { SectionLabel } from '../components';
import { space, tabular, useLogTheme } from '../theme';

/** Creation time, every revision with what changed, and the withdrawal if any. Earlier values are always kept. */
export function HistorySection({ entry, settings }: { entry: Entry; settings: Settings }) {
  const { p } = useLogTheme();
  const when = (iso: string): string => formatDateTime(iso, entry.utcOffsetMin);
  return (
    <>
      <SectionLabel icon="history">History</SectionLabel>
      <View style={styles.block} accessible accessibilityLabel={`Created ${when(entry.createdAt)}, entry number ${entry.seq}`}>
        <Text style={[styles.head, { color: p.ink }]}>{`Created, no. ${entry.seq}`}</Text>
        <Text style={[styles.time, tabular, { color: p.muted }]}>{when(entry.createdAt)}</Text>
      </View>
      {entry.revisions.map((rev) => (
        <View key={rev.n} style={[styles.block, { borderStartColor: p.revised }]}>
          <View style={styles.headRow}>
            <Icon name="edit" size={16} color={p.revised} />
            <Text style={[styles.head, { color: p.ink }]}>{`Revision ${rev.n}`}</Text>
          </View>
          <Text style={[styles.time, tabular, { color: p.muted }]}>{when(rev.at)}</Text>
          {rev.changes.map((c) => {
            const was = fieldValueText(c.field, c.before, entry, settings, offsetAfterRevision(entry, rev.n - 1));
            const now = fieldValueText(c.field, c.after, entry, settings, offsetAfterRevision(entry, rev.n));
            return (
              <View key={c.field} accessible accessibilityLabel={`${fieldLabel(c.field)}. Was ${was}. Now ${now}`} style={styles.change}>
                <Text style={[styles.field, { color: p.muted }]}>{fieldLabel(c.field)}</Text>
                <Text style={[styles.was, { color: p.muted }]}>{`Was: ${was}`}</Text>
                <Text style={[styles.now, { color: p.ink }]}>{`Now: ${now}`}</Text>
              </View>
            );
          })}
        </View>
      ))}
      {entry.withdrawn ? (
        <View style={[styles.block, { borderStartColor: p.revised }]} accessible accessibilityLabel={`Withdrawn ${when(entry.withdrawn.at)}. Reason: ${entry.withdrawn.reason}`}>
          <View style={styles.headRow}>
            <Icon name="void" size={16} color={p.revised} />
            <Text style={[styles.head, { color: p.ink }]}>Withdrawn</Text>
          </View>
          <Text style={[styles.time, tabular, { color: p.muted }]}>{when(entry.withdrawn.at)}</Text>
          <Text style={[styles.now, { color: p.ink }]}>{entry.withdrawn.reason}</Text>
        </View>
      ) : null}
      <Text style={[styles.note, { color: p.muted }]}>Private log on this phone. Not tamper-proof.</Text>
    </>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: space.s, paddingStart: space.m, borderStartWidth: 2, borderStartColor: 'transparent', gap: 2, marginBottom: space.s },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  head: { fontSize: 16, fontWeight: '600' },
  time: { fontSize: 15 },
  change: { marginTop: space.s, gap: 1 },
  field: { fontSize: 13, fontWeight: '500' },
  was: { fontSize: 15 },
  now: { fontSize: 16 },
  note: { fontSize: 14, marginTop: space.s },
});
