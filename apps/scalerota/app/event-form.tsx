import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEvent, saveEvent } from '../src/data/repository';
import {
  CARE_KINDS, CARE_LABELS, dateKey, describeEvent, EVENT_KINDS, EVENT_LABELS, FEED_OUTCOMES, formatLengthCm, makeEvent, MAX_NAME,
  MAX_TEXT, newId, OUTCOME_LABELS, parseCount, parseGrams, parseLengthMm, SHED_KINDS, SHED_LABELS, type CareKind,
  type CareLogEvent, type EventKind, type FeedOutcome, type ShedKind,
} from '../src/domain/roster';
import { review } from '../src/review';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

function isKind(value: string | undefined): value is EventKind {
  return value !== undefined && (EVENT_KINDS as readonly string[]).includes(value);
}

export default function EventForm() {
  const params = useLocalSearchParams<{ animalId: string; id?: string; kind?: string }>();
  const { animals, events, summaries, refresh } = useRecords();
  const animal = animals.find((a) => a.id === params.animalId);
  const existing = params.id ? events.find((e) => e.id === params.id) : undefined;
  const lastFeed = summaries.find((s) => s.animal.id === params.animalId)?.lastFeed ?? null;

  const [kind, setKind] = useState<EventKind>(existing?.kind ?? (isKind(params.kind) ? params.kind : 'feed'));
  const [date, setDate] = useState<string | null>(existing?.date ?? dateKey(new Date()));
  const [item, setItem] = useState(existing?.kind === 'feed' ? existing.item : lastFeed?.item ?? '');
  const [count, setCount] = useState(String(existing?.kind === 'feed' ? existing.count : lastFeed?.count ?? 1));
  const [outcome, setOutcome] = useState<FeedOutcome>(existing?.kind === 'feed' ? existing.outcome : 'eaten');
  const [shed, setShed] = useState<ShedKind>(existing?.kind === 'shed' ? existing.shed : 'complete');
  const [grams, setGrams] = useState(existing?.kind === 'weight' ? String(existing.grams) : '');
  const [length, setLength] = useState(existing?.kind === 'weight' ? formatLengthCm(existing.lengthMm) : '');
  const [care, setCare] = useState<CareKind>(existing?.kind === 'care' ? existing.care : 'spot-clean');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!animal) {
    return (
      <Screen>
        <Body>This animal is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const build = (): CareLogEvent => {
    if (!date) throw new RangeError('Choose the date of this entry.');
    const base = { id: existing?.id ?? newId('evt'), animalId: animal.id, date, loggedAt: existing?.loggedAt ?? Date.now(), note };
    switch (kind) {
      case 'feed': return makeEvent({ ...base, kind, item, count: parseCount(count), outcome });
      case 'shed': return makeEvent({ ...base, kind, shed });
      case 'weight': {
        const g = parseGrams(grams);
        if (g === null) throw new RangeError('Enter the weight in whole grams.');
        return makeEvent({ ...base, kind, grams: g, lengthMm: parseLengthMm(length) });
      }
      case 'care': return makeEvent({ ...base, kind, care });
      case 'note': return makeEvent({ ...base, kind });
    }
  };

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const event = build();
      await saveEvent(event);
      hapticSuccess();
      // Only a newly logged meal that was eaten counts, never an edit, a refusal or other entry types.
      if (!existing && event.kind === 'feed' && event.outcome === 'eaten') review.completed();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This entry could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete this entry?', `${EVENT_LABELS[existing.kind]} on ${existing.date} (${describeEvent(existing)}) will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteEvent(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This entry could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : `Log ${EVENT_LABELS[kind].toLowerCase()}`} accessibilityLabel={existing ? 'Save changes' : `Log ${EVENT_LABELS[kind].toLowerCase()}`} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{animal.name}</Body>
      <Choice label="Entry type" options={EVENT_KINDS} labels={EVENT_LABELS} value={kind} onChange={setKind} />
      <DateField label="Date" value={date} onChange={setDate} />

      {kind === 'feed' ? (
        <>
          <Field label="Food item" value={item} onChangeText={setItem} placeholder="Optional, e.g. Small rat" maxLength={MAX_NAME} />
          <Field label="How many" value={count} onChangeText={(t) => setCount(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={2} />
          <Choice label="Outcome" options={FEED_OUTCOMES} labels={OUTCOME_LABELS} value={outcome} onChange={setOutcome} />
        </>
      ) : null}

      {kind === 'shed' ? <Choice label="Shed" options={SHED_KINDS} labels={SHED_LABELS} value={shed} onChange={setShed} /> : null}

      {kind === 'weight' ? (
        <>
          <Field label="Weight (grams)" value={grams} onChangeText={setGrams} keyboardType="number-pad" placeholder="e.g. 1250"
            help="Whole grams only." maxLength={7} autoFocus={!existing} />
          <Field label="Length (cm)" value={length} onChangeText={setLength} keyboardType="decimal-pad" placeholder="Optional, e.g. 92.5"
            help="Up to one decimal place." maxLength={6} />
        </>
      ) : null}

      {kind === 'care' ? <Choice label="Enclosure care" options={CARE_KINDS} labels={CARE_LABELS} value={care} onChange={setCare} /> : null}

      <Field label={kind === 'note' ? 'Note (required)' : 'Note'} value={note} onChangeText={setNote}
        placeholder={kind === 'note' ? 'What do you want to remember?' : 'Optional'} multiline maxLength={MAX_TEXT} />
      {existing ? <Button kind="danger" icon="delete" label="Delete entry" accessibilityLabel="Delete this entry" onPress={remove} /> : null}
    </Screen>
  );
}
