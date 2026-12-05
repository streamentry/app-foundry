import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { createEntry, editEntry } from '../src/data/repository';
import { minutesLate, parseHandoverForm, startOfMinute, type HandoverResult, type Party } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateTimeField, Field, MultiPick } from '../src/ui/fields';
import { RADIUS, space, useLogTheme } from '../src/ui/theme';
import { useEditing } from '../src/ui/useEditing';
import { useFormSave } from '../src/ui/useFormSave';

const RESULTS: readonly HandoverResult[] = ['happened', 'missed', 'cancelled'];
const RESULT_LABELS: Readonly<Record<HandoverResult, string>> = { happened: 'Happened', missed: 'Missed', cancelled: 'Cancelled' };

/** What the entry will read as, from the times and the grace in force, so the person sees it before saving. */
function preview(result: HandoverResult, scheduled: Date, actual: Date, grace: number): { icon: 'done' | 'soon'; text: string; late: boolean } | null {
  if (result !== 'happened') return null;
  const late = minutesLate(startOfMinute(scheduled).toISOString(), startOfMinute(actual).toISOString());
  return late > grace ? { icon: 'soon', text: `${late} min late`, late: true } : { icon: 'done', text: 'On time', late: false };
}

export default function HandoverForm() {
  const { p } = useLogTheme();
  const { records } = useApp();
  const { existing, missing } = useEditing('handover');
  const { error, setError, busy, save } = useFormSave();
  const start = startOfMinute(new Date());
  const [scheduled, setScheduled] = useState(existing ? new Date(existing.scheduledAt) : start);
  const [actual, setActual] = useState(existing?.actualAt ? new Date(existing.actualAt) : start);
  const [result, setResult] = useState<HandoverResult>(existing ? (existing.outcome === 'MISSED' ? 'missed' : existing.outcome === 'CANCELLED_AHEAD' ? 'cancelled' : 'happened') : 'happened');
  const [cancelledBy, setCancelledBy] = useState<Party | null>(existing?.cancelledBy ?? null);
  const [place, setPlace] = useState(existing?.place ?? '');
  const [kids, setKids] = useState<string[]>(existing ? [...existing.children] : []);
  const { settings } = records;
  if (missing) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const grace = existing ? existing.graceMinutes : settings.graceMinutes;
  const shown = preview(result, scheduled, actual, grace);
  const submit = () => void save(() => {
    const input = parseHandoverForm({ scheduledAt: scheduled, actualAt: actual, result, cancelledBy, place, children: kids });
    return existing ? editEntry(existing.id, input) : createEntry(input);
  }, !existing);

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the handover" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {shown ? (
        <View accessible accessibilityLabel={`Will read as ${shown.text}`} style={[styles.preview, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <Icon name={shown.icon} size={28} color={shown.late ? p.late : p.onTime} weight="semibold" />
          <Text style={[styles.previewText, { color: shown.late ? p.late : p.onTime }]}>{shown.text}</Text>
        </View>
      ) : null}
      <Choice
        label="Result" options={RESULTS} value={result} labels={RESULT_LABELS} onChange={setResult}
        icons={{ happened: 'done', missed: 'overdue', cancelled: 'close' }}
      />
      <DateTimeField label="Scheduled" value={scheduled} onChange={setScheduled} />
      {result === 'happened' ? <DateTimeField label="Actual time" value={actual} onChange={setActual} /> : null}
      {result === 'cancelled' ? (
        <Choice
          label="Cancelled by" options={['me', 'other'] as const} value={cancelledBy} onChange={setCancelledBy}
          labels={{ me: 'Me', other: settings.otherParentLabel }}
        />
      ) : null}
      <Field label="Place" icon="location" value={place} onChangeText={setPlace} maxLength={60} placeholder="School gate, home, ..." />
      <MultiPick label="Children" options={settings.children} value={kids} onChange={setKids} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: RADIUS.panel, padding: space.m, marginBottom: space.l },
  previewText: { fontSize: 22, fontWeight: '500' },
});
