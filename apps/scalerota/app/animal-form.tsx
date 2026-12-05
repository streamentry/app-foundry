import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { deleteAnimal, saveAnimal } from '../src/data/repository';
import { makeAnimal, MAX_INTERVAL_DAYS, MAX_NAME, MAX_TEXT, newId, SEX_LABELS, SEXES, type Sex } from '../src/domain/roster';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function AnimalForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { animals, events, refresh } = useRecords();
  const pro = usePro();
  const existing = id ? animals.find((a) => a.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [species, setSpecies] = useState(existing?.species ?? '');
  const [morph, setMorph] = useState(existing?.morph ?? '');
  const [sex, setSex] = useState<Sex>(existing?.sex ?? 'unknown');
  const [sinceDate, setSinceDate] = useState<string | null>(existing?.sinceDate ?? null);
  const [enclosure, setEnclosure] = useState(existing?.enclosure ?? '');
  const [interval, setInterval] = useState(existing?.feedIntervalDays ? String(existing.feedIntervalDays) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    const days = interval.trim() ? Number(interval.trim()) : null;
    if (days !== null && (!Number.isInteger(days) || days < 1 || days > MAX_INTERVAL_DAYS)) {
      setError(`Feeding interval must be a whole number of days from 1 to ${MAX_INTERVAL_DAYS}.`);
      return;
    }
    if (!existing && !canAddAsset(PRO_PLAN, animals.length, pro.isPro).allowed) {
      router.replace({ pathname: '/pro', params: { reason: 'animals' } });
      return;
    }
    try {
      setSaving(true);
      const animal = makeAnimal({
        id: existing?.id ?? newId('ani'), name, species, morph, sex, sinceDate, enclosure, feedIntervalDays: days, notes,
      });
      await saveAnimal(animal);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This animal could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const count = events.filter((e) => e.animalId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      count ? `This also deletes ${count} log entr${count === 1 ? 'y' : 'ies'}. This cannot be undone.` : 'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteAnimal(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This animal could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Add animal'} accessibilityLabel={existing ? 'Save changes' : 'Add to roster'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Mango" maxLength={MAX_NAME} autoFocus={!existing} returnKeyType="next" />
      <Field label="Species" value={species} onChangeText={setSpecies} placeholder="Optional, e.g. Ball python" maxLength={MAX_NAME} />
      <Field label="Morph" value={morph} onChangeText={setMorph} placeholder="Optional" maxLength={MAX_NAME} />
      <Choice label="Sex" options={SEXES} labels={SEX_LABELS} value={sex} onChange={setSex} />
      <DateField label="Hatched or acquired (optional)" value={sinceDate} onChange={setSinceDate} optional />
      <Field label="Enclosure label" value={enclosure} onChangeText={setEnclosure} placeholder="Optional, e.g. Rack A · Tub 3" maxLength={MAX_NAME}
        help="Shown on the tile's label strip." />
      <Field
        label="Feeding interval (days)"
        value={interval}
        onChangeText={(t) => setInterval(t.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder="Optional"
        help="Your own schedule, counted from the last feeding. Never suggested."
        maxLength={3}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Anything you want on the record" multiline maxLength={MAX_TEXT} />
      {existing ? (
        <Button kind="danger" icon="delete" label="Delete animal" accessibilityLabel="Delete animal and its log" hint="Removes the whole care log from this device" onPress={remove} />
      ) : null}
    </Screen>
  );
}
