import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  describeDate, describeHours, DONE_BY_LABELS, formatHours, formatMoney, gapText, plural, serviceGaps, serviceName, SERVICE_LABELS, sortEntries, spokenText,
  type ServiceSummary,
} from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { ChartHeader, Neatline, StatusTag } from '../../src/ui/chart';
import { Body, Button, EmptyState, IconButton, ListScreen, Screen, SectionLabel } from '../../src/ui/components';
import { MIN_TARGET, SERVICE_WORD, soundingText, space, toneColor, useChartTheme } from '../../src/ui/theme';

function LimitLine({ label, value, note }: { label: string; value: string; note: string | null }) {
  const { p } = useChartTheme();
  return (
    <View style={styles.limit} accessible accessibilityLabel={spokenText(`${label}: ${value}${note ? `. ${note}` : ''}`)}>
      <Text style={[styles.limitLabel, { color: p.muted }]}>{label}</Text>
      <Text style={[styles.limitValue, { color: p.ink }]}>{value}</Text>
      {note ? <Text style={[styles.limitNote, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

function rule(s: ServiceSummary): string {
  const parts = [
    s.item.intervalMonths !== null ? `every ${plural(s.item.intervalMonths, 'month')}` : null,
    s.item.intervalHours !== null ? `every ${s.item.intervalHours} engine hours` : null,
  ].filter(Boolean);
  if (parts.length === 0) return 'No interval set. Edit the item to add one.';
  return `Your interval: ${parts.join(' or ')}${parts.length > 1 ? ', whichever first' : ''}, from the last service.`;
}

function hoursNote(s: ServiceSummary): string | null {
  if (s.hoursGap === 'no-hours-at-last') return 'Engine hours were not noted at the last service, so hours cannot be counted.';
  return describeHours(s);
}

export default function ServiceItemDetail() {
  const { p } = useChartTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fleet, records } = useRecords();
  const vessel = fleet.find((v) => v.services.some((s) => s.item.id === id));
  const summary = vessel?.services.find((s) => s.item.id === id);

  if (!vessel || !summary) {
    return (
      <Screen>
        <Body>This service item is no longer in your records.</Body>
        <Button kind="quiet" icon="chevronLeft" label="Back" onPress={() => router.back()} />
      </Screen>
    );
  }

  const { item } = summary;
  const name = serviceName(item);
  const history = sortEntries(records.entries.filter((e) => e.itemId === item.id));
  const gaps = serviceGaps(history);
  const c = toneColor(p, summary.status);

  const header = (
    <>
      <Stack.Screen options={{
        title: name,
        headerRight: () => (
          <IconButton icon="edit" ruled={false} label={`Edit ${name}`} onPress={() => router.push({ pathname: '/item-form', params: { vesselId: item.vesselId, id: item.id } })} />
        ),
      }} />
      <ChartHeader icon="wrench" kicker={`${vessel.vessel.name.toUpperCase()} · ${SERVICE_LABELS[item.kind].toUpperCase()}`} title={name} note={item.notes || undefined} />

      <Neatline>
        <View style={styles.dueTop}>
          <View style={styles.dueTitle}>
            <Icon name="calendar" size={16} color={c} weight="semibold" />
            <Text style={[styles.dueLabel, { color: c }]}>NEXT DUE</Text>
          </View>
          <StatusTag word={SERVICE_WORD[summary.status]} tone={summary.status} />
        </View>
        {item.intervalMonths !== null ? (
          <LimitLine label="By date" value={summary.dueDate ?? '—'} note={summary.dueDate ? describeDate(summary) : 'Starts after the first logged service'} />
        ) : null}
        {item.intervalHours !== null ? (
          <LimitLine
            label="By engine hours"
            value={summary.dueAtMeter !== null ? `${formatHours(summary.dueAtMeter)} h` : '—'}
            note={summary.last ? hoursNote(summary) : 'Starts after the first logged service with hours'}
          />
        ) : null}
        <Text style={[styles.rule, { color: p.muted }]}>{rule(summary)}</Text>
      </Neatline>

      <SectionLabel icon="history">{`Service log · ${history.length}`}</SectionLabel>
      {history.length === 0 ? (
        <EmptyState icon="history" title="Nothing logged yet.">
          <Body muted>Log the last service to start the count.</Body>
        </EmptyState>
      ) : null}
    </>
  );

  return (
    <ListScreen
      header={header}
      data={history}
      keyExtractor={(e) => e.id}
      footer={<Button icon="wrench" label="Log service" accessibilityLabel="Log this service" onPress={() => router.push({ pathname: '/entry-form', params: { itemId: item.id } })} />}
      after={summary.spentMinor > 0 ? <Text style={[styles.total, { color: p.muted }]}>{`Recorded spend: ${formatMoney(summary.spentMinor)}`}</Text> : null}
      renderItem={(e) => {
        const hours = e.tenths !== null ? `${formatHours(e.tenths)} h${e.meterReset ? ' (meter reset)' : ''}` : 'hours not noted';
        const cost = e.costMinor !== null ? formatMoney(e.costMinor) : null;
        const gap = gaps.get(e.id);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={spokenText(`${e.date}, ${DONE_BY_LABELS[e.doneBy]}, ${hours}${cost ? `, cost ${cost}` : ''}${gap ? `, ${gapText(gap).replace(' · ', ', ')} since the previous service` : ''}${e.note ? `. ${e.note}` : ''}`)}
            accessibilityHint="Edit this log entry"
            onPress={() => router.push({ pathname: '/entry-form', params: { itemId: item.id, id: e.id } })}
            style={({ pressed }) => [styles.entry, { borderBottomColor: p.rule, backgroundColor: pressed ? p.depth : 'transparent' }]}
          >
            <View style={styles.entryLine}>
              <Text style={[styles.entryDate, { color: p.ink }]}>{e.date}</Text>
              <Text style={[styles.entryHours, { color: p.ink }]}>{hours}</Text>
            </View>
            <Text style={[styles.entryMeta, { color: p.muted }]}>{[DONE_BY_LABELS[e.doneBy], cost].filter(Boolean).join(' · ')}</Text>
            {gap ? (
              <View style={styles.gapRow}>
                <Icon name="history" size={14} color={p.muted} />
                <Text style={[styles.gapLabel, { color: p.muted }]}>{gapText(gap)}</Text>
              </View>
            ) : null}
            {e.note ? <Text style={[styles.entryNote, { color: p.ink }]}>{e.note}</Text> : null}
            <Icon name="chevronRight" size={16} color={p.muted} weight="semibold" style={styles.entryChevron} />
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  dueTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.s },
  dueTitle: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  entryChevron: { position: 'absolute', right: 0, top: space.m },
  dueLabel: { fontSize: 13, fontWeight: '700', letterSpacing: 1.6 },
  limit: { paddingVertical: space.s },
  limitLabel: { fontSize: 13, fontWeight: '600', letterSpacing: 0.6 },
  limitValue: { ...soundingText, fontSize: 30, fontWeight: '600' },
  limitNote: { fontSize: 15, lineHeight: 21 },
  rule: { fontSize: 14, lineHeight: 20, marginTop: space.s },
  entry: { minHeight: MIN_TARGET + 16, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.m },
  entryLine: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.s },
  entryDate: { ...soundingText, fontSize: 18, fontWeight: '600' },
  entryHours: { ...soundingText, fontSize: 17 },
  entryMeta: { fontSize: 14, marginTop: 2 },
  entryNote: { fontSize: 15, lineHeight: 21, marginTop: 2 },
  gapRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: 2 },
  gapLabel: { ...soundingText, fontSize: 14 },
  total: { ...soundingText, fontSize: 15, marginTop: space.m },
});
