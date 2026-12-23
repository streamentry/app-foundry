import { Alert } from 'react-native';
import { deleteAllData } from '../../data/repository.ts';
import { t, tn } from '../../i18n';
import { clearExports, pickBackup, restoreBackup, shareBackup } from '../../services/files.ts';
import { cancelEverything, dropRechecks } from '../../services/reminders.ts';
import { useHold } from '../../state/AppState';
import type { Run } from '../useRunner.ts';

/** A two-button question. Closing it any other way counts as Cancel. */
const confirm = (title: string, body: string, action: string, cancel = t('common.cancel')): Promise<boolean> => new Promise((resolve) => Alert.alert(
  title, body,
  [{ text: cancel, style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

/** Backup, restore and delete, each confirmed before anything is replaced or removed. */
export function useRecordFiles(run: Run) {
  const { refresh } = useHold();
  const backup = () => void run(async () => { await shareBackup(); return null; });
  const restore = () => void run(async () => {
    const picked = await pickBackup();
    if (!picked) return null;
    const contents = [tn('count.unit', picked.units.length), tn('count.reading', picked.readings.length)].join(' · ');
    if (!(await confirm(t('settings.replaceTitle'), t('settings.replaceMessage', { contents }), t('common.replace')))) return null;
    await restoreBackup(picked);
    await dropRechecks();
    await refresh();
    return t('settings.restored');
  });
  const deleteAll = () => void run(async () => {
    if (!(await confirm(t('settings.deleteTitle'), t('settings.deleteMessage'), t('common.continue')))) return null;
    if (!(await confirm(t('settings.deleteLastTitle'), t('settings.deleteLastMessage'), t('settings.deleteEverything'), t('settings.keep')))) return null;
    await deleteAllData();
    clearExports();
    await cancelEverything();
    await refresh();
    return t('settings.wiped');
  });
  return { backup, restore, deleteAll };
}
