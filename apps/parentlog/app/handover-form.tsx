import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { createEntry, editEntry } from '../src/data/repository';
import { fieldsChanged, handoverDefaults, minutesLate, parseHandoverForm, startOfMinute, type HandoverResult, type Party } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateTimeField, Field, MultiPick } from '../src/ui/fields';
import { RADIUS, space, useLogTheme } from '../src/ui/theme';
import { useDiscardGuard } from '../src/ui/useDiscardGuard';
import { useEditing } from '../src/ui/useEditing';
import { useFormSave } from '../src/ui/useFormSave';

/** The values the form opened with. Any difference later means unsaved changes. */
type HandoverFields = {
  scheduled: Date; actual: Date; result: HandoverResult; cancelledBy: Party | null; place: string; kids: string[];
};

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
  const { settings } = records;
  const { existing, missing } = useEditing('handover');
  const { error, setError, busy, save } = useFormSave();
  const [snapshot] = useState((): { values: HandoverFields; prefilled: boolean } => {
    const now = startOfMinute(new Date());
    const d = existing ? null : handoverDefaults(records.entries, new Date(), settings.children);
    const values: HandoverFields = {
      scheduled: existing ? new Date(existing.scheduledAt) : (d?.scheduledAt ?? now),
      actual: existing?.actualAt ? new Date(existing.actualAt) : now,
      result: existing ? (existing.outcome === 'MISSED' ? 'missed' : existing.outcome === 'CANCELLED_AHEAD' ? 'cancelled' : 'happened') : 'happened',
      cancelledBy: existing?.cancelledBy ?? null,
      place: existing?.place ?? d?.place ?? '',
      kids: existing ? [...existing.children] : d ? [...d.children] : [],
    };
    return { values, prefilled: !existing && d !== null };
  });
  const initial = snapshot.values;
  const prefilled = snapshot.prefilled;
  const [scheduled, setScheduled] = useState(initial.scheduled);
  const [actual, setActual] = useState(initial.actual);
  const [result, setResult] = useState<HandoverResult>(initial.result);
  const [cancelledBy, setCancelledBy] = useState<Party | null>(initial.cancelledBy);
  const [place, setPlace] = useState(initial.place);
  const [kids, setKids] = useState<string[]>([...initial.kids]);
  const allowLeave = useDiscardGuard(!missing && fieldsChanged(initial, { scheduled, actual, result, cancelledBy, place, kids }));
  if (missing) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const grace = existing ? existing.graceMinutes : settings.graceMinutes;
  const shown = preview(result, scheduled, actual, grace);
  const submit = () => void save(() => {
    const input = parseHandoverForm({ scheduledAt: scheduled, actualAt: actual, result, cancelledBy, place, children: kids });
    return existing ? editEntry(existing.id, input) : createEntry(input);
  }, !existing, allowLeave);

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the handover" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {shown ? (
        <View accessible accessibilityLabel={`Will read as ${shown.text}`} style={[styles.preview, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <Icon name={shown.icon} size={28} color={shown.late ? p.late : p.onTime} weight="semibold" />
          <Text style={[styles.previewText, { color: shown.late ? p.late : p.onTime }]}>{shown.text}</Text>
        </View>
      ) : null}
      {prefilled ? (
        <View accessible accessibilityLabel="Place, children and scheduled time are from your last handover" style={styles.prefill}>
          <Icon name="history" size={16} color={p.muted} />
          <Text style={[styles.prefillText, { color: p.muted }]}>From your last handover</Text>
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
  prefill: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.l },
  prefillText: { fontSize: 15 },
});
