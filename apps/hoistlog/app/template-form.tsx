import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTemplate, saveTemplate } from '../src/data/repository';
import { makeTemplate, newId, parseInterval } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function TemplateForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { templates, refresh } = useRecords();
  const existing = id ? templates.find((t) => t.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [interval, setInterval] = useState(existing ? String(existing.intervalMonths) : '');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      const months = parseInterval(interval);
      if (months === null) { setError('Enter the interval in months, like 1, 12 or 60.'); return; }
      await saveTemplate(makeTemplate({ id: existing?.id ?? newId('tpl'), name, intervalMonths: months }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This template could not be saved.');
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(`Delete “${existing.name}”?`, 'Tasks already on units are not changed. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete template', style: 'destructive', onPress: async () => {
          try {
            await deleteTemplate(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This template could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Save template'} onPress={save} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Task name" value={name} onChangeText={setName} placeholder="For example Annual test" maxLength={80} autoFocus={!existing} />
      <Field label="Interval in months" value={interval} onChangeText={setInterval} keyboardType="number-pad" placeholder="1, 3, 12, 60"
        help="Your own interval. Confirm against your jurisdiction and your maintenance control program." maxLength={3} />
      {existing ? <Button kind="danger" label="Delete this template" onPress={remove} /> : null}
    </Screen>
  );
}
