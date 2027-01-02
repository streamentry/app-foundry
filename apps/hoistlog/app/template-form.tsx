import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTemplate, saveTemplate } from '../src/data/repository';
import { makeTemplate, newId, parseInterval } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { localizeError, t } from '../src/i18n';
import { Banner, Button, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function TemplateForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { templates, refresh } = useRecords();
  const existing = id ? templates.find((tpl) => tpl.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [interval, setInterval] = useState(existing ? String(existing.intervalMonths) : '');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      const months = parseInterval(interval);
      if (months === null) { setError(t.tasks.intervalPrompt); return; }
      await saveTemplate(makeTemplate({ id: existing?.id ?? newId('tpl'), name, intervalMonths: months }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? localizeError(e.message, t) : t.templates.saveFailed);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(t.templates.deleteTitle(existing.name), t.templates.deleteBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.templates.deleteAction, style: 'destructive', onPress: async () => {
          try {
            await deleteTemplate(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? localizeError(e.message, t) : t.templates.deleteFailed);
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button label={existing ? t.common.saveChanges : t.templates.saveTemplate} icon="save" onPress={save} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label={t.tasks.fieldName} value={name} onChangeText={setName} placeholder={t.tasks.nameExample} maxLength={80} autoFocus={!existing} />
      <Field label={t.tasks.fieldInterval} value={interval} onChangeText={setInterval} keyboardType="number-pad" placeholder={t.tasks.intervalPlaceholder}
        help={t.templates.intervalHelp} maxLength={3} />
      {existing ? <Button kind="danger" label={t.templates.deleteThis} icon="delete" onPress={remove} /> : null}
    </Screen>
  );
}
