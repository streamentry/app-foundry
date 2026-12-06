import { useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteTask, saveTask } from '../src/data/repository';
import { parseTaskForm, REPEAT_LABELS, REPEATS, type Repeat } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Choice, DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A task with a due date and an optional weekly or monthly repeat. Monthly on day 29 to 31 clamps to the month's last day. */
export default function TaskForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, today } = useApp();
  const existing = id ? records.tasks.find((t) => t.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [dueDate, setDueDate] = useState<string | null>(existing?.dueDate ?? today);
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'none');

  const submit = () => void save(async () => {
    await saveTask({ id: existing?.id, ...parseTaskForm({ title, dueDate, repeat }) });
  });

  const removing = useRef(false);
  const remove = async () => {
    if (!existing || removing.current) return;
    removing.current = true;
    try {
      if (!(await confirm('Delete this task?', `"${existing.title}" will be removed. This cannot be undone.`, 'Delete'))) return;
      await save(() => deleteTask(existing.id));
    } finally {
      removing.current = false;
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save task" accessibilityLabel="Save the task" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Title" icon="todo" value={title} onChangeText={setTitle} maxLength={120} autoFocus={!existing} />
      <DateField label="Due date" value={dueDate} onChange={setDueDate} />
      <Choice label="Repeat" options={REPEATS} labels={REPEAT_LABELS} value={repeat} onChange={setRepeat} help="Ticking a repeating task adds the next one." />
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this task" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
