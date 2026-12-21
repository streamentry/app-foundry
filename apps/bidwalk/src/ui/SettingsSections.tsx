import { useState } from 'react';
import { Alert } from 'react-native';
import { deleteAllRecords, saveSettings } from '../data/repository';
import {
  deviceDecimalSeparator, formatRatePercent, localizeNumberText, makeSettings, parseRatePercent, type ParsedBackup, type Settings,
} from '../domain/index.ts';
import { pickBackup, restoreBackup, shareBackup, shareLinesCSV } from '../services/files';
import { Body, Button, Field, SectionLabel } from './components';
import { hapticSuccess } from './haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const confirm = (title: string, message: string, action: string) => new Promise<boolean>((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

const restoreMessage = (b: ParsedBackup): string => `This backup has ${plural(b.bids.length, 'bid', 'bids')} and ${plural(b.tombstones.length, 'deleted-draft number', 'deleted-draft numbers')}. Everything currently in BidWalk will be replaced. This cannot be undone.`;

const rateText = (bps: number): string => (bps ? formatRatePercent(bps, deviceDecimalSeparator()) : '');

/** Business details shown on the PDFs, and the rates offered on new bids. No rate is ever pre-filled. */
export function DetailsSection({ settings, run, busy, refresh }: { settings: Settings; run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const sep = deviceDecimalSeparator();
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [contact, setContact] = useState(settings.businessContact);
  const [markup, setMarkup] = useState(rateText(settings.defaultMarkupBps));
  const [contingency, setContingency] = useState(rateText(settings.defaultContingencyBps));
  const save = () => void run(async () => {
    await saveSettings(makeSettings({
      businessName, businessContact: contact, defaultMarkupBps: parseRatePercent(markup, sep), defaultContingencyBps: parseRatePercent(contingency, sep),
    }));
    hapticSuccess();
    await refresh();
    return 'Saved. These details appear on the PDFs you share.';
  });
  return (
    <>
      <SectionLabel icon="business">On your PDFs</SectionLabel>
      <Field icon="business" label="Business name" value={businessName} onChangeText={setBusinessName} placeholder="Shown at the top of each PDF" maxLength={80} />
      <Field icon="person" label="Contact details" value={contact} onChangeText={setContact} placeholder="Phone, email" multiline maxLength={1000} />
      <Field icon="tag" label="Default markup (%)" value={markup} onChangeText={setMarkup} keyboardType="decimal-pad" maxLength={6}
        placeholder={localizeNumberText('Optional, e.g. 10', sep)} help="Offered on new bids. You can change it on each bid." />
      <Field icon="tag" label="Default contingency (%)" value={contingency} onChangeText={setContingency} keyboardType="decimal-pad" maxLength={6}
        placeholder={localizeNumberText('Optional, e.g. 5', sep)} />
      <Button icon="save" label="Save details" onPress={save} disabled={busy} />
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
    if (!(await confirm('Delete all records?', 'Every bid and number history on this device will be removed. Files you exported or backed up elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirm('Delete everything?', 'This is the last step. All records and your business details will be erased and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  return (
    <>
      <SectionLabel icon="privacy">Your records</SectionLabel>
      <Body muted>Your bids stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export all lines as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareLinesCSV(), 'line', 'lines')}.`)} />
      <Button kind="quiet" icon="backup" label="Save backup" accessibilityLabel="Save a backup file" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" icon="restore" label="Restore backup" accessibilityLabel="Restore from a backup file" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />
    </>
  );
}
