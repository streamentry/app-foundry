import { View } from 'react-native';
import { deleteItem, saveItem } from '../src/data/repository.ts';
import { makeItem, MAX_ITEMS, PHASE_LABELS, PHASES, type Phase } from '../src/domain/checklist.ts';
import { newId } from '../src/domain/text.ts';
import { useHold } from '../src/state/AppState';
import { Body, Heading, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { ListEditor } from '../src/ui/ListEditor';

export default function Tasks() {
  const { items, refresh } = useHold();
  const save = (phase: Phase) => async (id: string | null, label: string) => {
    const existing = id ? items.find((i) => i.id === id) : undefined;
    if (!existing && items.length >= MAX_ITEMS) throw new RangeError(`ColdHold keeps up to ${MAX_ITEMS} tasks.`);
    await saveItem(makeItem({ id: existing?.id ?? newId('task'), name: label, phase: existing?.phase ?? phase }));
    hapticSuccess();
    await refresh();
  };
  const remove = async (id: string) => { await deleteItem(id); await refresh(); };
  return (
    <Screen>
      <Heading title="Edit tasks" note="Your own wording. These are generic headings, not a required or complete list." />
      <Body muted>Removing a task also removes its past ticks from the log.</Body>
      {PHASES.map((phase) => (
        <View key={phase}>
          <SectionLabel>{PHASE_LABELS[phase]}</SectionLabel>
          <ListEditor
            rows={items.filter((i) => i.phase === phase).map((i) => ({ id: i.id, label: i.name }))}
            addLabel={`Add ${PHASE_LABELS[phase].toLowerCase()} task`}
            placeholder="Task name"
            max={MAX_ITEMS}
            onSave={save(phase)}
            onDelete={remove}
            deleteMessage="Its ticks on past days are removed from the log too. This cannot be undone."
          />
        </View>
      ))}
    </Screen>
  );
}
