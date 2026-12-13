import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEntry, saveEntry } from '../src/data/repository';
import {
  CATEGORIES, CATEGORY_LABELS, creditsText, dateKey, daysBetween, ENTRY_STATUS_LABELS, ENTRY_STATUSES, inCycle, makeEntry, newId,
  openCycle, parseCredits, repeatDraft, type Category, type EntryStatus,
} from '../src/domain/certs';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function EntryForm() {
  const { certId, id, from } = useLocalSearchParams<{ certId: string; id?: string; from?: string }>();
  const { certs, cycles, entries, refresh } = useRecords();
  const cert = certs.find((c) => c.id === certId);
  const existing = id ? entries.find((e) => e.id === id) : undefined;
  const cycle = existing ? cycles.find((c) => c.id === existing.cycleId) : cert ? openCycle(cert.id, cycles) : null;
  const today = dateKey(new Date());
  const source = !existing && from ? entries.find((e) => e.id === from) : undefined;
  const draft = source ? repeatDraft(source, today) : null;

  const [date, setDate] = useState<string | null>(existing?.date ?? draft?.date ?? today);
  const [title, setTitle] = useState(existing?.title ?? draft?.title ?? '');
  const [provider, setProvider] = useState(existing?.provider ?? draft?.provider ?? '');
  const [category, setCategory] = useState<Category>(existing?.category ?? draft?.category ?? 'training');
  const [credits, setCredits] = useState(existing ? creditsText(existing.quarters) : draft ? creditsText(draft.quarters) : '');
  const [evidence, setEvidence] = useState(existing?.evidence ?? draft?.evidence ?? '');
  const [note, setNote] = useState(existing?.note ?? draft?.note ?? '');
  const [status, setStatus] = useState<EntryStatus>(existing?.status ?? draft?.status ?? 'logged');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!cert || !cycle) {
    return (
      <Screen>
        <Body>This certification or cycle is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const outside = date !== null && !inCycle(cycle, date);

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date of the activity.'); return; }
    if (daysBetween(today, date) > 0) { setError('Log activities once they have happened. The date cannot be in the future.'); return; }
    try {
      const quarters = parseCredits(credits);
      if (quarters === null) { setError('Enter the credits for this activity, e.g. 1.5.'); return; }
      setSaving(true);
      const entry = makeEntry({
        id: existing?.id ?? newId('cr'), certId: cert.id, cycleId: cycle.id, date, title, provider, category,
        quarters, evidence, note, status,
      });
      await saveEntry(entry);
      hapticSuccess();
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
    Alert.alert('Delete this entry?', `“${existing.title}” on ${existing.date} (${creditsText(existing.quarters)} credits) will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteEntry(existing.id);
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
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Log credits'} accessibilityLabel={existing ? 'Save changes' : 'Log credits'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${cert.name} · cycle ${cycle.start} – ${cycle.end}`}</Body>
      <DateField label="Date of activity" value={date} onChange={setDate} maximumDate={new Date()} />
      {outside ? <Banner text="Outside the cycle: kept in the ledger, not counted." /> : null}
      <Field label="Activity" value={title} onChangeText={setTitle} placeholder="Course, session or talk title" maxLength={80} autoFocus={!existing} />
      <Field label="Provider" value={provider} onChangeText={setProvider} placeholder="Optional" maxLength={80} />
      <Choice label="Category" options={CATEGORIES} labels={CATEGORY_LABELS} value={category} onChange={setCategory} />
      <Field
        label="Credits"
        value={credits}
        onChangeText={setCredits}
        keyboardType="decimal-pad"
        placeholder="e.g. 1.5"
        help="Steps of 0.25, as your issuer's rules give it."
        maxLength={7}
      />
      <Field label="Evidence" value={evidence} onChangeText={setEvidence} placeholder="Certificate number, link or file name"
        help="Where your proof is kept. No files stored." maxLength={300} autoCapitalize="none" autoCorrect={false} />
      <Choice label="Status (your own note)" options={ENTRY_STATUSES} labels={ENTRY_STATUS_LABELS} value={status} onChange={setStatus}
        help="Only the issuer can accept credits." />
      <Field label="Note" value={note} onChangeText={setNote} placeholder="Topics covered, domain, audit notes…" multiline maxLength={500} />
      {existing && openCycle(cert.id, cycles) ? (
        <Button kind="quiet" icon="history" label="Log again" accessibilityLabel="Log this activity again today"
          hint="Opens a new entry with the same title, provider, category and credits"
          onPress={() => router.replace({ pathname: '/entry-form', params: { certId: cert.id, from: existing.id } })} />
      ) : null}
      {existing ? <Button kind="danger" icon="delete" label="Delete entry" accessibilityLabel="Delete this entry" onPress={remove} /> : null}
    </Screen>
  );
}
