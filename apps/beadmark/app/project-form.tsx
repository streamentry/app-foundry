import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteProject, saveProject } from '../src/data/repository';
import { makeProject, newId, plural, ticketCountFor } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirmDestructive, explainBlocked } from '../src/ui/confirmations';
import { Field } from '../src/ui/inputs';
import { hapticSuccess } from '../src/ui/haptics';

export default function ProjectForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, refresh } = useRecords();
  const existing = id ? data.projects.find((p) => p.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      await saveProject(makeProject({ id: existing?.id ?? newId('pj'), name, notes }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This project could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const tickets = ticketCountFor(data.tickets, 'projectId', existing.id);
    if (tickets > 0) {
      explainBlocked('This project has tickets', `${existing.name} has ${plural(tickets, 'logged ticket', 'logged tickets')}. Tickets are permanent records, so the project cannot be deleted. Export its CSV first if you need a copy.`);
      return;
    }
    confirmDestructive({
      title: 'Delete this project?', text: `${existing.name} will be removed. This cannot be undone.`, button: 'Delete',
      action: async () => { await deleteProject(existing.id); await refresh(); router.dismissAll(); }, onError: setError,
    });
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Save project'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Project name" value={name} onChangeText={setName} placeholder="e.g. Tank farm, line 3" maxLength={80} autoFocus={!existing} />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional, e.g. client or job number" multiline maxLength={500} />
      {existing ? <Button kind="danger" label="Delete this project" onPress={remove} /> : null}
    </Screen>
  );
}
