import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTemplate, saveTemplate } from '../../src/data/repository';
import { duplicateTemplate, makeTemplate } from '../../src/domain/checklist.ts';
import { newId } from '../../src/domain/text.ts';
import type { ChecklistSection } from '../../src/domain/types.ts';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, Field, Screen } from '../../src/ui/components';
import { hapticSuccess } from '../../src/ui/haptics';
import { TemplateEditor } from '../../src/ui/TemplateEditor';

const blank = (): ChecklistSection[] => [{ id: newId('sec'), title: '', items: [{ id: newId('it'), text: '' }] }];

export default function ChecklistEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { templates, refresh } = useRecords();
  const existing = id && id !== 'new' ? templates.find((t) => t.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [sections, setSections] = useState<ChecklistSection[]>(() => (existing ? [...existing.sections] : blank()));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (id !== 'new' && !existing) {
    return <Screen><Body>This checklist is no longer in your records.</Body><Button kind="quiet" label="Back" onPress={() => router.back()} /></Screen>;
  }

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This checklist could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const save = () => run(() => saveTemplate(makeTemplate({ id: existing?.id ?? newId('tpl'), name, sections })));
  const copy = () => existing ? run(() => saveTemplate(duplicateTemplate(makeTemplate({ id: existing.id, name, sections })))) : Promise.resolve();

  const remove = () => existing && Alert.alert(
    `Delete ${existing.name}?`,
    'Inspections already started or finished keep their own copy and are not changed. This cannot be undone.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete checklist', style: 'destructive', onPress: () => void run(() => deleteTemplate(existing.id)) }],
  );

  return (
    <Screen footer={<Button label="Save checklist" disabled={busy} onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} /> : null}
      <Field label="Checklist name" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
      <TemplateEditor sections={sections} onChange={setSections} />
      {existing ? <Button kind="quiet" label="Save a copy" disabled={busy} onPress={() => void copy()} /> : null}
      {existing ? <Button kind="danger" label="Delete this checklist" disabled={busy} onPress={remove} /> : null}
    </Screen>
  );
}
