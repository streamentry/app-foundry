import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import {
  dueFormulas, dueLines, dueWhen, sortLog, STARTER_CAPTION, STATUS_WORD, unsetText,
} from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, HeaderLink, Missing, PageHeader, Screen, SectionLabel, StatusTag } from '../../src/ui/components';
import { LogHeader, LogRow } from '../../src/ui/LogRow';
import { radius, space, statusColor, tabular, useTailTheme } from '../../src/ui/theme';
import { displayTenths } from '../../src/ui/numbers';

function Fact({ label, value }: { label: string; value: string }) {
  const { p } = useTailTheme();
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.factLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.factValue, tabular, { color: p.ink }]}>{value}</Text>
    </View>
  );
}

export default function ItemScreen() {
  const { p } = useTailTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, dues, entries } = useRecords();
  const item = items.find((i) => i.id === id);
  const due = dues.find((d) => d.item.id === id);
  if (!item || !due) return <Missing text="This item is no longer in your records." onClose={() => router.back()} />;

  const c = statusColor(p, due.status);
  const lines = dueLines(due);
  const history = sortLog(entries.filter((e) => e.itemIds.includes(item.id)));
  const interval = [
    item.intervalTenths !== null ? `${displayTenths(item.intervalTenths)} hr` : '',
    item.intervalMonths !== null ? `${item.intervalMonths} mo${item.endOfMonth ? ', end of month' : ''}` : '',
  ].filter(Boolean).join(' / ');

  return (
    <Screen footer={<Button label="Log maintenance" hint="Logs maintenance for this item" onPress={() => router.push({ pathname: '/log-form', params: { itemId: item.id } })} />}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => (
          <HeaderLink label="Edit" accessibilityLabel={`Edit ${item.name}`} onPress={() => router.push({ pathname: '/item-form', params: { aircraftId: item.aircraftId, id: item.id } })} />
        ),
      }} />
      <PageHeader reference={item.starter ? `STARTER ITEM` : 'ITEM'} title={item.name} note={item.starter ? STARTER_CAPTION : item.notes || undefined} />

      <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]} accessible accessibilityLabel={`${STATUS_WORD[due.status].toLowerCase()}. ${lines.join(', ') || unsetText(due)}`}>
        <StatusTag status={due.status} />
        {lines.length > 0 ? (
          <>
            {lines.map((line, i) => (
              <Text key={line} style={[i === 0 ? styles.big : styles.small, tabular, { color: i === 0 ? c : p.muted }]}>{line}</Text>
            ))}
            <Text style={[styles.when, tabular, { color: p.muted }]}>
              Due {dueWhen(due)}{due.hours && due.date ? `. The ${due.binding === 'hours' ? 'hours' : 'calendar'} limit comes first.` : ''}
            </Text>
          </>
        ) : <Text style={[styles.small, { color: p.muted }]}>{unsetText(due)}</Text>}
      </View>

      <SectionLabel>How it is worked out</SectionLabel>
      {dueFormulas(due).length === 0 ? <Body muted>Set an interval and when it was last done, and the working appears here.</Body> : null}
      {dueFormulas(due).map((f) => <Body key={f}>{f}</Body>)}

      <SectionLabel>This item</SectionLabel>
      <View style={styles.facts}>
        <Fact label="Interval" value={interval || 'Not set'} />
        <Fact label="Last done" value={item.lastDoneDate ?? 'Not set'} />
        <Fact label="Tach at last done" value={item.lastDoneTenths === null ? 'Not set' : `${displayTenths(item.lastDoneTenths)} hr`} />
      </View>

      <SectionLabel right={<Text style={[styles.count, tabular, { color: p.muted }]}>{history.length === 1 ? '1 entry' : `${history.length} entries`}</Text>}>
        Sign-off history
      </SectionLabel>
      {history.length === 0 ? (
        <Body muted>No logbook entries list this item yet. Log maintenance and tick it to record when it was done.</Body>
      ) : (
        <View>
          <LogHeader />
          {history.slice(0, 10).map((e) => (
            <LogRow key={e.id} entry={e} items={items} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: e.id } })} />
          ))}
          {history.length > 10 ? <Button kind="quiet" label="Open logbook" hint="Opens the full logbook" onPress={() => router.push('/logbook')} /> : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: radius, padding: space.l, gap: space.s },
  big: { fontSize: 36, lineHeight: 44 },
  small: { fontSize: 20, lineHeight: 26 },
  when: { fontSize: 15, lineHeight: 21 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  fact: { flexGrow: 1, flexBasis: 140, minWidth: 120 },
  factLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1.1 },
  factValue: { fontSize: 18, marginTop: 2 },
  count: { fontSize: 14 },
});
