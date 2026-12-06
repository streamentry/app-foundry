import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { SKIP_REASON_LABEL, SKIP_REASONS, type SkipReason } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { errorText } from '../src/ui/confirm';
import { Button, Choice, Field } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { Banner, Body, Screen } from '../src/ui/layout';

/** Skip needs a reason chip, Issue needs a short note. Clearing returns the task to not marked. */
export default function TaskResult() {
  const { visitId, taskId, state } = useLocalSearchParams<{ visitId: string; taskId: string; state: 'skipped' | 'issue' }>();
  const { visits, actions } = useRecords();
  const result = visits.find((v) => v.id === visitId)?.results.find((r) => r.taskId === taskId);
  const skipping = state === 'skipped';
  const [reason, setReason] = useState<SkipReason | null>(result?.state === 'skipped' ? result.skipReason : null);
  const [note, setNote] = useState(result?.state === state ? result.note : '');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      await actions.setResult(visitId, taskId, skipping ? 'skipped' : 'issue', { skipReason: skipping ? reason : null, note });
      hapticSuccess();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'That could not be saved.'));
    }
  };
  const clear = async () => {
    try {
      await actions.setResult(visitId, taskId, 'pending');
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'That could not be cleared.'));
    }
  };

  return (
    <Screen footer={<Button label={skipping ? 'Save skip' : 'Save issue'} icon="save" accessibilityLabel={skipping ? 'Save as skipped' : 'Save issue'} onPress={() => void save()} disabled={skipping ? reason === null : note.trim() === ''} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body>{result?.taskName ?? 'Task'}</Body>
      {skipping ? (
        <Choice<SkipReason> label="Reason" options={SKIP_REASONS} value={reason} onChange={setReason} labels={SKIP_REASON_LABEL} />
      ) : null}
      <Field label={skipping ? 'Note (optional)' : 'What is the issue?'} value={note} onChangeText={setNote} multiline maxLength={200} autoFocus={!skipping} placeholder={skipping ? 'Optional' : 'e.g. Sink is leaking'} />
      {result && result.state !== 'pending' ? <Button kind="quiet" label="Clear result" icon="undo" accessibilityLabel="Clear this result" onPress={() => void clear()} /> : null}
    </Screen>
  );
}
