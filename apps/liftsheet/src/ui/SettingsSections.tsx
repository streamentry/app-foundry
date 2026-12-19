import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { deleteAllRecords, saveSettings } from '../data/repository';
import { makeSettings, type Backup, type Settings } from '../domain/index.ts';
import { pickBackup, restoreBackup, shareBackup, shareInspectionsCSV } from '../services/files';
import { Body, Button, SectionLabel } from './components';
import { Field } from './fields';
import { hapticSuccess } from './haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const confirm = (title: string, message: string, action: string) => new Promise<boolean>((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

const restoreMessage = (b: Backup): string => `This backup has ${plural(b.inspections.length, 'inspection', 'inspections')} and ${plural(b.lines.length, 'estimate line', 'estimate lines')}. Everything currently in LiftSheet will be replaced. Numbers already used on this device are never reissued. This cannot be undone.`;

/** The shop rates screen link, and the business details printed on PDFs. */
export function DetailsSection({ settings, run, busy, refresh }: { settings: Settings; run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [contact, setContact] = useState(settings.businessContact);
  const save = () => void run(async () => {
    await saveSettings(makeSettings({ ...settings, businessName, businessContact: contact }));
    hapticSuccess();
    await refresh();
    return 'Saved. These details appear on the PDFs you share.';
  });
  return (
    <>
      <SectionLabel icon="business">Shop</SectionLabel>
      <Button kind="quiet" icon="money" label="Rates and markup" accessibilityLabel="Open shop labor rate, parts markup, currency and odometer unit" onPress={() => router.push('/rates')} />
      <Field label="Business name" icon="business" value={businessName} onChangeText={setBusinessName} placeholder="Shown at the top of each PDF" maxLength={80} />
      <Field label="Contact details" icon="call" value={contact} onChangeText={setContact} placeholder="Phone, email" multiline maxLength={1000} />
      <Button icon="save" label="Save details" accessibilityLabel="Save the business details" onPress={save} disabled={busy} />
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
    if (!(await confirm('Delete all records?', 'Every inspection, estimate line and number history on this device will be removed. Files you exported or backed up elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirm('Delete everything?', 'This is the last step. All records and your shop details will be erased and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  return (
    <>
      <SectionLabel icon="admin">Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not uploaded unless you choose where to send a file. Anonymous usage statistics are on until you turn them off in Settings.</Body>
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export all inspections as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareInspectionsCSV(), 'inspection', 'inspections')}.`)} />
      <Button kind="quiet" icon="backup" label="Back up" accessibilityLabel="Save a backup file" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" icon="restore" label="Restore" accessibilityLabel="Restore from a backup file" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />
    </>
  );
}
