import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteProject, saveProject } from '../src/data/repository';
import { deviceDecimalSeparator, formatMinorForEdit, localizeNumberText, makeProject, newId, parseMoney, type Project } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

interface Form { readonly name: string; readonly client: string; readonly address: string; readonly currency: string; readonly original: string; readonly notes: string }

function ProjectFields({ form, set, locked, isNew }: { form: Form; set: (patch: Partial<Form>) => void; locked: boolean; isNew: boolean }) {
  return (
    <>
      <Field label="Project name" value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Maple St kitchen" maxLength={80} autoFocus={isNew} />
      <Field label="Client" value={form.client} onChangeText={(client) => set({ client })} placeholder="Optional" maxLength={80} />
      <Field label="Address" value={form.address} onChangeText={(address) => set({ address })} placeholder="Optional" multiline maxLength={1000} />
      <Field
        label="Original contract amount"
        value={form.original}
        onChangeText={(original) => set({ original })}
        keyboardType="decimal-pad"
        placeholder={localizeNumberText('e.g. 250,000.00', SEP)}
        help="The contract sum before any change orders, with up to 2 decimals."
        maxLength={16}
      />
      <Field
        label="Currency code"
        value={form.currency}
        onChangeText={(currency) => set({ currency })}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={3}
        editable={!locked}
        help={locked ? 'Fixed once a project has change orders, so totals never mix currencies.' : 'Three letters, for example USD, CAD or EUR.'}
      />
      <Field label="Notes" value={form.notes} onChangeText={(notes) => set({ notes })} placeholder="Optional" multiline maxLength={500} />
    </>
  );
}

function confirmDelete(id: string, name: string, coCount: number, refresh: () => Promise<void>, onError: (message: string) => void): void {
  Alert.alert(
    `Delete ${name}?`,
    `This also deletes its ${coCount} change order${coCount === 1 ? '' : 's'} and the record of used numbers. This cannot be undone. Export or back up first if you may need them.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete project', style: 'destructive', onPress: async () => {
          try {
            await deleteProject(id);
            await refresh();
            router.dismissTo('/');
          } catch (e: unknown) {
            onError(e instanceof Error ? e.message : 'This project could not be deleted.');
          }
        },
      },
    ],
  );
}

const SEP = deviceDecimalSeparator();

function initialForm(p: Project | undefined): Form {
  return {
    name: p?.name ?? '', client: p?.client ?? '', address: p?.address ?? '', currency: p?.currency ?? 'USD',
    original: p ? formatMinorForEdit(p.originalMinor, SEP) : '', notes: p?.notes ?? '',
  };
}

export default function ProjectForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { projects, changeOrders, refresh } = useRecords();
  const existing = id ? projects.find((p) => p.id === id) : undefined;
  const coCount = existing ? changeOrders.filter((c) => c.projectId === existing.id).length : 0;

  const [form, setForm] = useState<Form>(() => initialForm(existing));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const originalMinor = parseMoney(form.original, SEP);
      if (originalMinor === null) throw new RangeError('Enter the original contract amount');
      const project = makeProject({
        id: existing?.id ?? newId('prj'), name: form.name, client: form.client, address: form.address,
        currency: form.currency.trim().toUpperCase(), originalMinor, nextNumber: existing?.nextNumber ?? 1, notes: form.notes,
      });
      await saveProject(project);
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
    if (existing) confirmDelete(existing.id, existing.name, coCount, refresh, (msg) => setError(msg));
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add project'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <ProjectFields form={form} set={(patch) => setForm((f) => ({ ...f, ...patch }))} locked={coCount > 0} isNew={!existing} />
      {existing ? (
        <>
          <Body muted>Changing the original amount re-works the revised contract sum from the approved change orders.</Body>
          <Button kind="danger" label="Delete project" hint="Also deletes its change orders" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
