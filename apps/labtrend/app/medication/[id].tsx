import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { deleteMedication, resumeMedicationRecord } from '../../src/data/repository';
import { EVENT_LABELS, lastDose, medicationEvents, medicationState } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, EmptyState, Row, Screen, SectionLabel } from '../../src/ui/components';
import { confirm } from '../../src/ui/confirm';
import { dateText, valueText } from '../../src/ui/format';
import { doseText } from '../../src/ui/MedicationRow';
import { MedChip } from '../../src/ui/status';
import { EVENT_ICON, space, tabular, useLabTheme } from '../../src/ui/theme';
import { useRunner } from '../../src/ui/useRunner';

/** One medication: current dose, its dated events, and the Change dose, Stop and Resume actions. */
export default function MedicationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { p } = useLabTheme();
  const { medications, today, sep, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const med = medications.find((m) => m.id === id);
  if (!med) return <Screen><EmptyState icon="medical" title="Medication not found" /></Screen>;

  const state = medicationState(med, today);
  const stopped = state === 'stopped';
  const resume = () => void run(async () => {
    if (!(await confirm('Resume this medication?', 'The end date is cleared and it shows as Active again.', 'Resume', false))) return null;
    await resumeMedicationRecord(med.id);
    await refresh();
    return null;
  });
  const remove = () => void run(async () => {
    if (!(await confirm('Delete this medication?', `${med.name} and its dated changes are removed from this device. Chart markers for it disappear.`, 'Delete'))) return null;
    await deleteMedication(med.id);
    await refresh();
    router.back();
    return null;
  });
  const events = medicationEvents([med]);
  const current = lastDose(med);
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Text accessibilityRole="header" style={[styles.name, { color: p.ink }]}>{med.name}</Text>
      <View style={styles.head}>
        <Text style={[styles.dose, tabular, { color: p.ink }]}>{doseText(med, today, sep)}</Text>
        <MedChip state={state} />
      </View>
      {med.schedule ? <Body muted>{med.schedule}</Body> : null}
      <SectionLabel icon="history">Dated changes</SectionLabel>
      {events.map((e, i) => (
        <Row
          key={`${e.date}${e.kind}${i}`}
          icon={EVENT_ICON[e.kind]}
          title={EVENT_LABELS[e.kind]}
          subtitle={`${dateText(e.date)}${e.doseMantissa !== null && e.doseDecimals !== null ? ` · ${valueText(e.doseMantissa, e.doseDecimals, sep)} ${e.doseUnit}` : ''}`}
        />
      ))}
      <Button icon="swap" label="Change dose" accessibilityLabel="Record a dose change" onPress={() => router.push(`/dose-form?id=${med.id}`)} disabled={busy || stopped} hint={stopped ? 'Resume first' : undefined} />
      {stopped
        ? <Button kind="quiet" icon="play" label="Resume" accessibilityLabel="Resume this medication" onPress={resume} disabled={busy} />
        : <Button kind="quiet" icon="stop" label="Stop" accessibilityLabel="Stop this medication on a date" onPress={() => router.push(`/stop-form?id=${med.id}`)} disabled={busy} />}
      <Button kind="quiet" icon="edit" label="Edit" accessibilityLabel="Edit name, dose, schedule and dates" onPress={() => router.push(`/medication-form?id=${med.id}`)} disabled={busy} />
      <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this medication" onPress={remove} disabled={busy} />
      <Text style={[styles.foot, { color: p.muted }]}>{`Current dose set ${dateText(current.date)}.`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 28, fontWeight: '700' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginVertical: space.s },
  dose: { fontSize: 34, fontWeight: '600' },
  foot: { fontSize: 14, marginTop: space.l },
});
