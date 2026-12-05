import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { decideLineRecord } from '../src/data/repository';
import { formatCurrency, lineFormula, lineTotalMinor, METHODS, METHOD_LABELS, type Method } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';
import { fonts, space, tabular, useLiftTheme } from '../src/ui/theme';

/** Records who answered, when and how. It is a note the owner types in, not an electronic signature. */
export default function Decision() {
  const { p } = useLiftTheme();
  const { inspectionId, lineId, mode } = useLocalSearchParams<{ inspectionId: string; lineId: string; mode: 'approved' | 'declined' }>();
  const { inspections, lines, today, refresh } = useRecords();
  const inspection = inspections.find((i) => i.id === inspectionId);
  const line = lines.find((l) => l.id === lineId);
  const [name, setName] = useState(inspection?.customerName ?? '');
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<Method>('inPerson');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const approve = mode !== 'declined';

  const commit = async () => {
    if (!line) return;
    setBusy(true);
    try {
      await decideLineRecord(line.id, approve ? 'approved' : 'declined', { name, date, method, note });
      if (approve) hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    setError(null);
    if (approve) { void commit(); return; }
    Alert.alert('Record this decline?', `${line?.description ?? 'This line'} stays on the sheet as declined history.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: () => void commit() },
    ]);
  };

  if (!line || !inspection) return <Screen><Banner tone="error" text="This line no longer exists." /></Screen>;
  const total = formatCurrency(lineTotalMinor(line), inspection.currency);
  return (
    <Screen footer={<Button icon={approve ? 'done' : 'refuse'} label={approve ? 'Save approval' : 'Save decline'} accessibilityLabel={approve ? 'Save the approval record' : 'Save the decline record'} disabled={busy} onPress={save} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{line.description}</Text>
      <Text style={[styles.formula, tabular, { color: p.muted }]}>{lineFormula(line, inspection.currency)}</Text>
      <Text style={[styles.total, tabular, { color: p.ink }]}>{total}</Text>
      <Field label="Name" icon="person" value={name} onChangeText={setName} placeholder="Who answered" maxLength={80} autoComplete="name" />
      <DateField label="Date" value={date} onChange={setDate} />
      <Choice<Method> label="Method" options={METHODS} value={method} onChange={setMethod} labels={METHOD_LABELS} />
      <Field label="Note" icon="note" value={note} onChangeText={setNote} placeholder="Optional" multiline maxLength={500} />
      <Text style={[styles.footnote, { color: p.muted }]}>Approval record — not an electronic signature.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 30, fontWeight: '800' },
  formula: { fontFamily: fonts.body, fontSize: 14, marginTop: space.xs },
  total: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 40, fontWeight: '800', marginBottom: space.l },
  footnote: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
});
