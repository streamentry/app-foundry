import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { addChecklistStep, renameChecklistStep } from '../src/data/repository';
import { canEditSteps } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds or renames one checklist step. The starter steps are plain suggestions and carry no legal content. */
export default function StepForm() {
  const { billId, stepId } = useLocalSearchParams<{ billId: string; stepId?: string }>();
  const { records } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const step = stepId ? bill?.steps.find((s) => s.id === stepId) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [title, setTitle] = useState(step?.title ?? '');

  if (!bill || !canEditSteps(bill.state) || (stepId && !step)) return <Screen><Body>The checklist can no longer be changed.</Body></Screen>;

  const submit = () => void save(() => (step ? renameChecklistStep(bill.id, step.id, title) : addChecklistStep(bill.id, title)));

  return (
    <Screen footer={<Button icon="save" label="Save step" accessibilityLabel="Save the checklist step" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Step" icon="list" value={title} onChangeText={setTitle} maxLength={120} autoFocus />
    </Screen>
  );
}
