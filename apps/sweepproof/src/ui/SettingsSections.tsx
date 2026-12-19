import { useState } from 'react';
import { dateKey, type Backup } from '../domain/index.ts';
import { pickBackup, shareBackup, shareVisitsCSV } from '../services/files';
import { useRecords, type WeekStart } from '../state/AppState';
import { confirmDestructive } from './confirm';
import { Button, Choice, Field } from './controls';
import { formatDate, weekdayName } from './format';
import { hapticSuccess } from './haptics';
import { Body, SectionLabel } from './layout';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const restoreMessage = (b: Backup): string =>
  `This backup has ${plural(b.sites.length, 'site', 'sites')} and ${plural(b.visits.length, 'visit', 'visits')}. Everything currently in SweepProof will be replaced. This cannot be undone.`;

/** Business details on reports and the first day of the week. */
export function DetailsSection({ run, busy }: { run: Run; busy: boolean }) {
  const { prefs, actions } = useRecords();
  const [name, setName] = useState(prefs.businessName);
  const [contact, setContact] = useState(prefs.businessContact);
  const save = () => void run(async () => {
    await actions.setPrefs({ businessName: name.trim(), businessContact: contact.trim(), onboarded: true });
    hapticSuccess();
    return 'Saved.';
  });
  const labels: Readonly<Record<WeekStart, string>> = { 0: weekdayName(0, 'long'), 1: weekdayName(1, 'long'), 6: weekdayName(6, 'long') };
  return (
    <>
      <SectionLabel icon="business">Your business</SectionLabel>
      <Field label="Business name" value={name} onChangeText={setName} placeholder="Shown on reports" maxLength={80} />
      <Field label="Contact" value={contact} onChangeText={setContact} placeholder="Phone or email" maxLength={120} />
      <Choice<WeekStart> label="Week starts on" options={[1, 0, 6]} value={prefs.weekStart} labels={labels} onChange={(w) => void actions.setPrefs({ weekStart: w })} />
      <Button label="Save details" icon="save" onPress={save} disabled={busy} />
    </>
  );
}

/** Export, backup, restore and delete-all. Restore asks first; delete-all asks twice. */
export function RecordsSection({ run, busy }: { run: Run; busy: boolean }) {
  const { prefs, actions } = useRecords();
  const saveBackup = () => void run(async () => {
    await shareBackup();
    await actions.setPrefs({ lastBackupAt: Date.now() });
    return null;
  });
  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    if (!(await confirmDestructive('Replace all records?', restoreMessage(backup), 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await actions.restore(backup);
    return 'Backup restored.';
  });
  const deleteAll = () => void run(async () => {
    if (!(await confirmDestructive('Delete all records?', 'Every site, checklist and visit on this device will be removed. Files you exported or backed up elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirmDestructive('Delete everything?', 'This is the last step. All records and your business details will be erased and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await actions.deleteAll();
    return 'All records were deleted from this device.';
  });
  return (
    <>
      <SectionLabel icon="backup">Your records</SectionLabel>
      <Body muted>Your records stay on this device unless you share a file. Anonymous usage statistics are on until you turn them off in Settings.</Body>
      <Button kind="quiet" label="Export CSV" icon="exportTable" accessibilityLabel="Export visits as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareVisitsCSV(), 'visit', 'visits')}.`)} />
      <Button kind="quiet" label="Save backup" icon="backup" accessibilityLabel="Save a backup file" disabled={busy} onPress={saveBackup} />
      <Body muted>{prefs.lastBackupAt === null ? 'No backup file made yet' : `Last backup file made ${formatDate(dateKey(prefs.lastBackupAt))}`}</Body>
      <Button kind="quiet" label="Restore backup" icon="restore" accessibilityLabel="Restore from a backup file" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all" icon="delete" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />
    </>
  );
}
