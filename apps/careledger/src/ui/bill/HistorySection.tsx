import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { dateLabel, type Bill, type EventKind } from '../../domain/index.ts';
import { IconButton, SectionLabel } from '../components';
import { space, tabular, useLedgerTheme } from '../theme';

const ICON: Readonly<Record<EventKind, IconName>> = {
  created: 'receipt', edited: 'edit', statement: 'document', state: 'chevronRight', payment: 'ok', appeal: 'calendar', note: 'note',
};

/** The bill's history, newest first, with an Add note action. Notes are allowed on every bill, locked or not. */
export function HistorySection({ bill }: { bill: Bill }) {
  const { p } = useLedgerTheme();
  const events = [...bill.events].reverse();
  return (
    <>
      <SectionLabel
        icon="history"
        right={<IconButton icon="add" label="Add note" hint="Adds a dated note to the history" onPress={() => router.push({ pathname: '/note-form', params: { billId: bill.id } })} />}
      >
        History
      </SectionLabel>
      {events.map((e) => (
        <View key={e.id} accessible accessibilityLabel={`${dateLabel(e.on)}: ${e.text}`} style={styles.row}>
          <Icon name={ICON[e.kind]} size={18} color={p.accent} />
          <Text style={[tabular, styles.date, { color: p.muted }]}>{dateLabel(e.on)}</Text>
          <Text style={[styles.text, { color: p.ink }]}>{e.text}</Text>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 40, flexDirection: 'row', alignItems: 'flex-start', gap: space.s, paddingVertical: space.s },
  date: { fontSize: 14, minWidth: 92, paddingTop: 1 },
  text: { flex: 1, fontSize: 16, lineHeight: 22 },
});
