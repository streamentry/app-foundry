import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteReading, saveReading } from '../src/data/repository';
import { dateKey, newId } from '../src/domain/dates';
import { recordReading } from '../src/domain/drying';
import { formatTenths, parseTenths } from '../src/domain/model';
import { deviceDecimalSeparator, localizeNumberText } from '../src/domain/decimalInput';

import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Missing, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useAction } from '../src/ui/useAction';
import { displayTenths } from '../src/ui/numbers';

const SEP = deviceDecimalSeparator();

export default function ReadingForm() {
  const { pointId, id } = useLocalSearchParams<{ pointId: string; id?: string }>();
  const { points, readings, refresh } = useRecords();
  const point = points.find((p) => p.id === pointId);
  const existing = id ? readings.find((r) => r.id === id) : undefined;
  const today = dateKey(new Date());
  const [date, setDate] = useState<string | null>(existing?.date ?? today);
  const [value, setValue] = useState(existing ? formatTenths(existing.tenths, SEP) : '');
  const { error, setError, busy, run } = useAction();

  if (!point || (id && !existing)) return <Missing what="point or reading" onClose={() => router.back()} />;
  const sameDay = date !== null && !existing && readings.some((r) => r.pointId === point.id && r.date === date);

  const save = async () => {
    if (!date) { setError('Choose the date of the reading.'); return; }
    const ok = await run(async () => {
      const tenths = parseTenths(value, SEP);
      if (tenths === null) throw new RangeError('Enter the meter reading, like 14.2');
      const reading = recordReading(
        readings, { jobId: point.jobId, pointId: point.id, date, tenths }, today, new Date().toISOString(), newId('rd'),
      );
      await saveReading(reading);
      hapticSuccess();
      await refresh();
    });
    if (ok) router.back();
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete this reading?', `The ${existing.date} reading of ${displayTenths(existing.tenths)} ${point.mode} will be removed from the log. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete reading', style: 'destructive', onPress: () => void run(async () => {
          await deleteReading(existing.id);
          await refresh();
          router.back();
        }, 'This reading could not be deleted.'),
      },
    ]);
  };

  return (
    <Screen footer={<Button label={existing ? 'Save change' : 'Save reading'} onPress={() => void save()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{point.location ? `${point.material} · ${point.location}` : point.material}</Body>
      {existing
        ? <Body>{`Date: ${existing.date}`}</Body>
        : <DateField label="Date of reading" value={date} onChange={setDate} maximumDate={new Date()} />}
      {sameDay ? <Banner text="This day already has a reading. Saving will change it and keep the first value in the log." /> : null}
      <Field label={`Reading (${point.mode})`} value={value} onChangeText={setValue} keyboardType="decimal-pad" placeholder={localizeNumberText('e.g. 14.2', SEP)} maxLength={7} autoFocus
        help={existing?.editedAt ? `Edited already. First value ${displayTenths(existing.originalTenths ?? existing.tenths)}.` : 'Changes are timestamped and the first value is kept.'} />
      {existing ? <Button kind="danger" label="Delete this reading" onPress={remove} disabled={busy} /> : null}
    </Screen>
  );
}
