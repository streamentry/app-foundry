import { useState } from 'react';
import { Alert } from 'react-native';
import { deleteAllRecords, saveSettings } from '../data/repository';
import { deviceDecimalSeparator, formatRatePercent, localizeNumberText, makeSettings, parseRatePercent, type Backup, type Settings } from '../domain/index.ts';
import { pickBackup, restoreBackup, shareBackup, shareChangeOrdersCSV } from '../services/files';
import { Body, Button, Field, SectionLabel } from './components';
import { hapticSuccess } from './haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const confirm = (title: string, message: string, action: string) => new Promise<boolean>((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

const restoreMessage = (b: Backup): string => `This backup has ${plural(b.projects.length, 'project', 'projects')}, ${plural(b.changeOrders.length, 'change order', 'change orders')} and ${plural(b.tombstones.length, 'deleted-draft number', 'deleted-draft numbers')}. Everything currently in ChangeSlip will be replaced. This cannot be undone.`;

/** Business details shown on the PDFs and the default tax rate. */
export function DetailsSection({ settings, run, busy, refresh }: { settings: Settings; run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [contact, setContact] = useState(settings.businessContact);
  const [tax, setTax] = useState(settings.defaultTaxBps ? formatRatePercent(settings.defaultTaxBps, deviceDecimalSeparator()) : '');
  const save = () => void run(async () => {
    await saveSettings(makeSettings({ businessName, businessContact: contact, defaultTaxBps: parseRatePercent(tax, deviceDecimalSeparator()) }));
    hapticSuccess();
    await refresh();
    return 'Saved. These details appear on the PDFs you share.';
  });
  return (
    <>
      <SectionLabel>On your PDFs</SectionLabel>
      <Field label="Business name" value={businessName} onChangeText={setBusinessName} placeholder="Shown at the top of each PDF" maxLength={80} />
      <Field label="Contact details" value={contact} onChangeText={setContact} placeholder="Phone, email, licence number if you wish" multiline maxLength={1000} />
      <Field label="Default tax rate (%)" value={tax} onChangeText={setTax} keyboardType="decimal-pad" placeholder={localizeNumberText('Optional, e.g. 8.25', deviceDecimalSeparator())}
        help="Offered on new change orders. You can change it on each one." maxLength={6} />
      <Button label="Save details" onPress={save} disabled={busy} />
    </>
  );
}

/** Export, backup, restore and delete-all. Restore and delete-all ask before anything changes; delete-all asks twice. */
export function RecordsSection({ run, busy, refresh }: { run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    if (!(await confirm('Replace all records?', restoreMessage(backup), 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    if (!(await confirm('Delete all records?', 'Every project, change order and number history on this device will be removed. Files you exported or backed up elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirm('Delete everything?', 'This is the last step. All records and your business details will be erased and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  return (
    <>
      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not uploaded unless you choose where to send a file. Anonymous usage statistics are on until you turn them off in Settings.</Body>
      <Button kind="quiet" label="Export CSV" hint="Saves all change orders as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareChangeOrdersCSV(), 'change order', 'change orders')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />
    </>
  );
}
