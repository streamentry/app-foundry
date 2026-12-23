import { View } from 'react-native';
import { deleteItem, saveItem } from '../src/data/repository.ts';
import { makeItem, MAX_ITEMS, PHASE_KEYS, PHASES, type Phase } from '../src/domain/checklist.ts';
import { UserError } from '../src/domain/messages.ts';
import { newId } from '../src/domain/text.ts';
import { t } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { ListEditor } from '../src/ui/ListEditor';
import { Screen } from '../src/ui/Screen';
import { useHoldTheme } from '../src/ui/theme.ts';

export default function Tasks() {
  const { p } = useHoldTheme();
  const { items, refresh } = useHold();
  const save = (phase: Phase) => async (id: string | null, label: string) => {
    const existing = id ? items.find((i) => i.id === id) : undefined;
    if (!existing && items.length >= MAX_ITEMS) throw new UserError('err.maxTasks', { max: MAX_ITEMS });
    await saveItem(makeItem({ id: existing?.id ?? newId('task'), name: label, phase: existing?.phase ?? phase }));
    hapticSuccess();
    await refresh();
  };
  const remove = async (id: string) => { await deleteItem(id); await refresh(); };
  return (
    <Screen testID="tasks">
      {PHASES.map((phase) => (
        <View key={phase}>
          <SectionLabel icon={{ ink: p.accent, soft: p.coldSoft, icon: phase === 'opening' ? 'sunrise' : 'sunset' }}>{t(PHASE_KEYS[phase])}</SectionLabel>
          <ListEditor testID={phase} rows={items.filter((i) => i.phase === phase).map((i) => ({ id: i.id, label: i.name }))} addLabel={t('tasks.add')} max={MAX_ITEMS} onSave={save(phase)} onDelete={remove} deleteMessage={t('tasks.deleteMessage')} />
        </View>
      ))}
    </Screen>
  );
}
