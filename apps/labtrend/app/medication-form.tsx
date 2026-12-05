import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { saveMedication } from '../src/data/repository';
import { formatValue, newId, parseFlexible, toEditText, type Medication } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { Chip, DateField, Field, Toggle } from '../src/ui/fields';
import { space } from '../src/ui/theme';
import { useFormSave } from '../src/ui/useFormSave';

const DOSE_UNITS = ['mg', 'mcg', 'mL', 'units', 'tablets'] as const;

/** A medication: name, starting dose, unit, schedule text, start date and an optional end date. */
export default function MedicationForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { medications, person, today, sep } = useApp();
  const existing = id ? medications.find((m) => m.id === id) : undefined;
  const first = existing?.doses[0];
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const [dose, setDose] = useState(first ? formatValue(first.mantissa, first.decimals, sep) : '');
  const [unit, setUnit] = useState(existing?.doseUnit ?? 'mg');
  const [schedule, setSchedule] = useState(existing?.schedule ?? '');
  const [start, setStart] = useState(existing?.startDate ?? today);
  const [hasEnd, setHasEnd] = useState(existing?.endDate != null);
  const [end, setEnd] = useState(existing?.endDate ?? today);

  const submit = () => void save(async () => {
    const parsed = parseFlexible(dose, sep);
    const startStep = { id: first?.id ?? newId('d'), date: start, mantissa: parsed.mantissa, decimals: parsed.decimals };
    const med: Medication = {
      id: existing?.id ?? newId('m'), personId: existing?.personId ?? person?.id ?? '', name, doseUnit: unit, schedule,
      startDate: start, endDate: hasEnd ? end : null, doses: [startStep, ...(existing?.doses.slice(1) ?? [])],
    };
    await saveMedication(med);
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the medication" onPress={submit} disabled={busy || !name.trim() || !dose.trim()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" icon="medical" value={name} onChangeText={setName} maxLength={60} autoFocus={!existing} />
      <Field label={existing && existing.doses.length > 1 ? 'Starting dose' : 'Dose'} icon="number" value={dose} onChangeText={setDose} keyboardType="decimal-pad" maxLength={12} placeholder={toEditText('12.5', sep)} />
      <Field label="Dose unit" icon="tag" value={unit} onChangeText={setUnit} maxLength={16} autoCapitalize="none" autoCorrect={false} />
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Common dose units">
        {DOSE_UNITS.map((u) => <Chip key={u} label={u} on={unit === u} onPress={() => setUnit(u)} />)}
      </View>
      <Field label="Schedule" icon="clock" value={schedule} onChangeText={setSchedule} maxLength={60} placeholder="Morning, with food" />
      <DateField label="Start date" value={start} onChange={(v) => v && setStart(v)} />
      <Toggle label="Has an end date" value={hasEnd} onChange={setHasEnd} />
      {hasEnd ? <DateField label="End date" value={end} onChange={(v) => v && setEnd(v)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l } });
