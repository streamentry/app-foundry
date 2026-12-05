import { Alert } from 'react-native';
import { router } from 'expo-router';
import { deleteInspectionRecord, setInspectionStatus } from '../data/repository';
import { formatNumber, type Inspection } from '../domain/index.ts';
import { Button, SectionLabel } from './components';
import { hapticSuccess } from './haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

interface Props {
  readonly inspection: Inspection;
  readonly today: string;
  readonly run: Run;
  readonly busy: boolean;
  readonly refresh: () => Promise<void>;
  readonly onShareReport: () => Promise<void>;
}

/** Share the report, mark the sheet done or reopen it, or delete it. Deleting asks first and keeps the number as skipped. */
export function InspectionActions({ inspection, today, run, busy, refresh, onShareReport }: Props) {
  const done = inspection.status === 'done';
  const toggle = () => void run(async () => {
    await setInspectionStatus(inspection.id, done ? 'open' : 'done');
    if (!done) hapticSuccess();
    await refresh();
    return null;
  });
  const remove = () => Alert.alert(
    `Delete ${formatNumber(inspection.number)}?`,
    `The inspection, its grades and its estimate lines will be erased. The number ${formatNumber(inspection.number)} is never used again. This cannot be undone.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => void run(async () => {
          await deleteInspectionRecord(inspection.id, today);
          await refresh();
          router.dismissTo('/');
          return null;
        }),
      },
    ],
  );
  return (
    <>
      <SectionLabel icon="document">Inspection</SectionLabel>
      <Button kind="quiet" icon="share" label="Share report" accessibilityLabel="Share the inspection report as a PDF" disabled={busy} onPress={() => void run(async () => { await onShareReport(); return null; })} />
      <Button kind="quiet" icon={done ? 'undo' : 'done'} label={done ? 'Reopen' : 'Mark done'} accessibilityLabel={done ? 'Reopen this inspection' : 'Mark this inspection done'} disabled={busy} onPress={toggle} />
      <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this inspection" disabled={busy} onPress={remove} />
    </>
  );
}
