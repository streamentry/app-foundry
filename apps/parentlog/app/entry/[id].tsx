import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { KIND_LABELS } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, Screen } from '../../src/ui/components';
import { DetailFields } from '../../src/ui/entry/DetailFields';
import { HistorySection } from '../../src/ui/entry/HistorySection';
import { ReimbursementActions } from '../../src/ui/entry/ReimbursementActions';
import { KIND_ICON, describeEntry, entryStatus, timeText } from '../../src/ui/status';
import { RADIUS, space, tabular, useLogTheme } from '../../src/ui/theme';
import { useRunner } from '../../src/ui/useRunner';

const FORMS = { handover: '/handover-form', incident: '/incident-form', expense: '/expense-form', note: '/note-form' } as const;

export default function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { p } = useLogTheme();
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const entry = records.entries.find((e) => e.id === id);
  if (!entry) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const status = entryStatus(entry);
  const { title } = describeEntry(entry, records.settings);
  const runAndRefresh = async (task: () => Promise<string | null>) => run(async () => {
    const text = await task();
    await refresh();
    return text;
  });
  const edit = () => router.push({ pathname: FORMS[entry.kind], params: { id: entry.id } } as Href);
  return (
    <Screen footer={entry.withdrawn ? undefined : <Button icon="edit" label="Edit" accessibilityLabel={`Edit this ${entry.kind}`} onPress={edit} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name={KIND_ICON[entry.kind]} size={28} color={p.accent} />
        </View>
        <View style={styles.heroText}>
          <Text accessibilityRole="header" style={[styles.heroTitle, { color: p.ink }]} numberOfLines={3}>{entry.kind === 'handover' || entry.kind === 'expense' ? title : KIND_LABELS[entry.kind]}</Text>
          <Text style={[styles.heroTime, tabular, { color: p.muted }]}>{timeText(entry)}</Text>
          {status ? (
            <View style={styles.statusRow}>
              <Icon name={status.icon} size={18} color={p[status.color]} weight="semibold" />
              <Text style={[styles.status, { color: p[status.color] }]}>{status.label}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <DetailFields entry={entry} settings={records.settings} />
      {entry.kind === 'expense' ? <ReimbursementActions entry={entry} busy={busy} run={runAndRefresh} /> : null}
      <HistorySection entry={entry} settings={records.settings} />
      {entry.withdrawn ? null : (
        <Button
          kind="quiet" icon="void" label="Withdraw" accessibilityLabel="Withdraw this entry with a reason" hint="The entry stays in the log, marked withdrawn"
          onPress={() => router.push({ pathname: '/withdraw-form', params: { id: entry.id } })}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  disc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  heroText: { flex: 1, gap: 2 },
  heroTitle: { fontSize: 20, fontWeight: '600' },
  heroTime: { fontSize: 15 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  status: { fontSize: 16, fontWeight: '500' },
});
