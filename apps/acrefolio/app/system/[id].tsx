import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describeDue, formatMoney, isDueOverrideSatisfied, sortEntries, SYSTEM_LABELS, WORK_LABELS } from '../../src/domain/property';
import { dueProgress, spokenDate } from '../../src/domain/display';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, EmptyState, IconButton, ListScreen, Screen, SectionLabel, StatusStamp, SurveyHeader } from '../../src/ui/components';
import { fonts, MIN_TARGET, space, STATUS_WORD, statusColor, SYSTEM_ICON, useAcreTheme } from '../../src/ui/theme';

export default function SystemDetail() {
  const { p } = useAcreTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, entries, today } = useRecords();
  const summary = summaries.find((s) => s.system.id === id);

  if (!summary) {
    return (
      <Screen>
        <Body>This system is no longer in your records.</Body>
        <Button kind="quiet" icon="chevronLeft" label="Back" accessibilityLabel="Back to all systems" onPress={() => router.back()} />
      </Screen>
    );
  }

  const { system } = summary;
  const history = sortEntries(entries.filter((e) => e.systemId === system.id));
  const c = statusColor(p, summary.status);
  const plan = system.dueOverride && !isDueOverrideSatisfied(system, history)
    ? `Date set by you`
    : system.intervalMonths
      ? `Repeats every ${system.intervalMonths} months`
      : 'No repeat interval set';
  const statusWord = STATUS_WORD[summary.status];
  const statusSentence = statusWord.charAt(0) + statusWord.slice(1).toLowerCase();
  const progress = dueProgress(summary.last?.date ?? null, summary.due, today);
  const dueSpoken = `Next due ${summary.due ? spokenDate(summary.due) : 'not set'}. ${statusSentence}. ${describeDue(summary)}. ${plan}.`;

  const header = (
    <>
      <Stack.Screen options={{
        headerRight: () => (
          <IconButton icon="edit" label={`Edit ${system.name}`}
            onPress={() => router.push({ pathname: '/system-form', params: { id: system.id } })} />
        ),
      }} />
      <SurveyHeader icon={SYSTEM_ICON[system.kind]} plot={SYSTEM_LABELS[system.kind].toUpperCase()} title={system.name} note={system.notes || undefined} />

      <View style={[styles.dueBox, { borderColor: c, backgroundColor: p.paper }]} accessible accessibilityLabel={dueSpoken}>
        <View style={styles.dueTop}>
          <Text style={[styles.dueLabel, { color: p.muted }]}>NEXT DUE</Text>
          <StatusStamp status={summary.status} />
        </View>
        <Text style={[styles.dueDate, { color: c }]}>{summary.due ?? 'Not set'}</Text>
        <Text style={[styles.dueLine, { color: c }]}>{describeDue(summary)}</Text>
        {progress !== null ? (
          <View style={[styles.track, { backgroundColor: p.rule }]} importantForAccessibility="no" accessibilityElementsHidden>
            <View style={[styles.fill, { backgroundColor: c, width: `${Math.round(progress * 100)}%` }]} />
          </View>
        ) : null}
        <View style={styles.planRow}>
          <Icon name="calendar" size={16} color={p.muted} weight="semibold" />
          <Text style={[styles.plan, { color: p.muted }]}>{plan}</Text>
        </View>
      </View>

      <SectionLabel>{`Service history · ${history.length}`}</SectionLabel>
      {history.length === 0 ? <EmptyState icon="wrench" title="No services yet." /> : null}
    </>
  );

  return (
    <ListScreen
      header={header}
      data={history}
      keyExtractor={(e) => e.id}
      footer={<Button icon="addCircle" label="Log service" accessibilityLabel="Log a service" onPress={() => router.push({ pathname: '/service-form', params: { systemId: system.id } })} />}
      after={summary.spentMinor > 0 ? (
        <Text style={[styles.total, { color: p.muted }]}>Recorded spend: {formatMoney(summary.spentMinor)}</Text>
      ) : null}
      renderItem={(e, i) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${WORK_LABELS[e.work]} on ${spokenDate(e.date)}${e.contractor ? ` by ${e.contractor}` : ''}${e.costMinor !== null ? `, cost ${formatMoney(e.costMinor)}` : ''}${e.note ? `. ${e.note}` : ''}`}
          accessibilityHint="Edit this service"
          onPress={() => router.push({ pathname: '/service-form', params: { systemId: system.id, id: e.id } })}
          style={({ pressed }) => [styles.entry, { opacity: pressed ? 0.7 : 1 }]}
        >
          <View style={styles.gutter}>
            <View style={[styles.dot, { borderColor: p.accent, backgroundColor: i === 0 ? p.accent : p.canvas }]} />
            {i < history.length - 1 ? <View style={[styles.line, { backgroundColor: p.rule }]} /> : null}
          </View>
          <View style={styles.entryBody}>
            <Text style={[styles.entryDate, { color: p.muted }]}>{e.date}</Text>
            <Text style={[styles.entryWork, { color: p.ink }]}>
              {WORK_LABELS[e.work]}{e.contractor ? ` · ${e.contractor}` : ''}
            </Text>
            {e.costMinor !== null ? <Text style={[styles.entryCost, { color: p.ink }]}>{formatMoney(e.costMinor)}</Text> : null}
            {e.note ? <Text style={[styles.entryNote, { color: p.muted }]}>{e.note}</Text> : null}
          </View>
          <View style={styles.chev}>
            <Icon name="chevronRight" size={18} color={p.muted} weight="semibold" />
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  dueBox: { borderWidth: 1.5, borderRadius: 4, padding: space.l },
  dueTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dueLabel: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1.2 },
  dueDate: { fontFamily: fonts.mono, fontSize: 30, fontWeight: '700', marginTop: space.s },
  dueLine: { fontSize: 17, fontWeight: '600' },
  track: { height: 6, borderRadius: 3, marginTop: space.m, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.s },
  plan: { fontSize: 14, lineHeight: 20, flexShrink: 1 },
  chev: { justifyContent: 'flex-start', paddingTop: 6 },
  entry: { flexDirection: 'row', minHeight: MIN_TARGET + 20 },
  gutter: { width: 28, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, marginTop: 4 },
  line: { width: 2, flex: 1, marginTop: 2 },
  entryBody: { flex: 1, paddingBottom: space.l, paddingLeft: space.s },
  entryDate: { fontFamily: fonts.mono, fontSize: 14 },
  entryWork: { fontFamily: fonts.serif, fontSize: 19, fontWeight: '700', marginTop: 2 },
  entryCost: { fontFamily: fonts.mono, fontSize: 15, marginTop: 2 },
  entryNote: { fontSize: 15, lineHeight: 21, marginTop: 2 },
  total: { fontFamily: fonts.mono, fontSize: 14, marginTop: space.s },
});
