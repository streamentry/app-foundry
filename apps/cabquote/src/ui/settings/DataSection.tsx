import { deleteAllData } from '../../data/repository';
import type { Backup } from '../../domain/index.ts';
import { pickBackup, restoreBackup, shareBackup, shareCSV } from '../../services/files';
import { Body, Button, SectionLabel } from '../components';
import { confirm } from '../confirm';
import { plural } from '../format';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const restoreMessage = (b: Backup): string => `This backup has ${plural(b.quotes.length, 'quote', 'quotes')}, ${plural(b.invoices.length, 'invoice', 'invoices')} and ${plural(b.customers.length, 'customer', 'customers')}. Everything currently in CabQuote will be replaced. Numbers already issued are skipped, not reused. This cannot be undone.`;

/** Export, backup, restore and delete-all. Restore asks once; delete-all asks twice. */
export function DataSection({ run, busy, refresh }: { run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    if (!(await confirm('Replace all records?', restoreMessage(backup), 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    if (!(await confirm('Delete all data?', 'Every customer, quote, invoice, deposit, payment, price book item and your business details on this device will be removed. Files you exported elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirm('Delete everything?', 'This is the last step. Everything is erased, document numbers start again from 1, and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllData();
    await refresh();
    return 'All data was deleted from this device.';
  });

  return (
    <>
      <SectionLabel icon="offline">Your data</SectionLabel>
      <Body muted>Your records stay on this device and are not uploaded unless you share a file. Anonymous usage statistics are on until you turn them off in Settings.</Body>
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export quotes, invoices and payments as CSV" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareCSV(), 'document', 'documents')}.`)} />
      <Button kind="quiet" icon="backup" label="Save backup" accessibilityLabel="Save a backup file" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" icon="restore" label="Restore backup" accessibilityLabel="Restore from a backup file" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all data" disabled={busy} onPress={deleteAll} />
    </>
  );
}
