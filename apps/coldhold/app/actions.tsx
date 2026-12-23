import { deleteAction, saveAction } from '../src/data/repository.ts';
import { makeActionOption, MAX_ACTIONS } from '../src/domain/corrective.ts';
import { UserError } from '../src/domain/messages.ts';
import { newId } from '../src/domain/text.ts';
import { t } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { Heading } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { ListEditor } from '../src/ui/ListEditor';
import { Screen } from '../src/ui/Screen';

export default function Actions() {
  const { actions, refresh } = useHold();
  const save = async (id: string | null, label: string) => {
    if (!id && actions.length >= MAX_ACTIONS) throw new UserError('err.maxActions', { max: MAX_ACTIONS });
    await saveAction(makeActionOption({ id: id ?? newId('act'), label }));
    hapticSuccess();
    await refresh();
  };
  const remove = async (id: string) => { await deleteAction(id); await refresh(); };
  return (
    <Screen testID="actions">
      <Heading title={t('nav.actions')} note={t('actions.note')} />
      <ListEditor testID="action" rows={actions} addLabel={t('actions.add')} max={MAX_ACTIONS} onSave={save} onDelete={remove} deleteMessage={t('actions.deleteMessage')} />
    </Screen>
  );
}
