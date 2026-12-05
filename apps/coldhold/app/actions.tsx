import { deleteAction, saveAction } from '../src/data/repository.ts';
import { makeActionOption, MAX_ACTIONS } from '../src/domain/corrective.ts';
import { newId } from '../src/domain/text.ts';
import { useHold } from '../src/state/AppState';
import { Body, Heading, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { ListEditor } from '../src/ui/ListEditor';

export default function Actions() {
  const { actions, refresh } = useHold();
  const save = async (id: string | null, label: string) => {
    if (!id && actions.length >= MAX_ACTIONS) throw new RangeError(`ColdHold keeps up to ${MAX_ACTIONS} actions.`);
    await saveAction(makeActionOption({ id: id ?? newId('act'), label }));
    hapticSuccess();
    await refresh();
  };
  const remove = async (id: string) => { await deleteAction(id); await refresh(); };
  return (
    <Screen>
      <Heading title="Corrective actions" note="Shown when a reading is outside a unit's limits. Edit the starting list to match how your kitchen works." />
      <Body muted>Past readings keep the wording they were saved with, so renaming or removing an action never changes the log.</Body>
      <ListEditor
        rows={actions.map((a) => ({ id: a.id, label: a.label }))}
        addLabel="Add an action"
        placeholder="For example: moved stock to the walk-in"
        max={MAX_ACTIONS}
        onSave={save}
        onDelete={remove}
        deleteMessage="Past readings keep their wording. Without any action in the list, an out-of-range reading cannot be saved."
      />
    </Screen>
  );
}
