import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteWelder, saveWelder } from '../src/data/repository';
import { assertStampFree, makeWelder, newId, plural, ticketCountFor, type Welder } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirmDestructive, explainBlocked } from '../src/ui/confirmations';
import { Field } from '../src/ui/inputs';
import { hapticSuccess } from '../src/ui/haptics';

async function submitWelder(id: string, values: { stamp: string; name: string; notes: string }, others: readonly Welder[]): Promise<Welder> {
  const welder = makeWelder({ id, ...values });
  assertStampFree(others, welder);
  await saveWelder(welder);
  return welder;
}

function removeWelder(existing: Welder, tickets: number, refresh: () => Promise<void>, onError: (m: string) => void): void {
  if (tickets > 0) {
    explainBlocked('This welder has tickets', `${existing.name} has ${plural(tickets, 'logged ticket', 'logged tickets')}. Tickets are permanent records, so the welder cannot be deleted. Export a backup first if you need a copy.`);
    return;
  }
  confirmDestructive({
    title: 'Delete this welder?', text: `${existing.name} (${existing.stamp}) and their qualified processes will be removed. This cannot be undone.`, button: 'Delete',
    action: async () => { await deleteWelder(existing.id); await refresh(); router.dismissAll(); }, onError,
  });
}

export default function WelderForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, refresh } = useRecords();
  const existing = id ? data.welders.find((w) => w.id === id) : undefined;
  const [stamp, setStamp] = useState(existing?.stamp ?? '');
  const [name, setName] = useState(existing?.name ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const welder = await submitWelder(existing?.id ?? newId('wd'), { stamp, name, notes }, data.welders);
      hapticSuccess();
      await refresh();
      if (existing) router.back();
      else router.replace({ pathname: '/qualification-form', params: { welderId: welder.id, first: '1' } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This welder could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Save and add a process'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {!existing ? <Body muted>Next you will add the processes this welder is qualified in. Continuity is tracked per qualified process.</Body> : null}
      <Field label="Stamp ID" value={stamp} onChangeText={setStamp} placeholder="e.g. W-014" maxLength={20} autoCapitalize="characters" autoCorrect={false} autoFocus={!existing}
        help="The stamp or ID this welder uses. Each welder needs a different one." />
      <Field label="Name" value={name} onChangeText={setName} placeholder="Full name" maxLength={80} />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional" multiline maxLength={500} />
      {existing ? <Button kind="danger" label="Delete this welder" onPress={() => removeWelder(existing, ticketCountFor(data.tickets, 'welderId', existing.id), refresh, setError)} /> : null}
    </Screen>
  );
}
