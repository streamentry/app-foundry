import { useState } from 'react';
import { Text, View } from 'react-native';
import { deleteAllRecords, saveSettings } from '../data/repository';
import { makeSettings, UNIT_LABELS, UNIT_SYSTEMS, type Backup, type Settings } from '../domain/index.ts';
import { pickBackup, restoreBackup, shareBackup, shareQuotesCSV } from '../services/files';
import { Body, Button, SectionLabel } from './components';
import { ask } from './dialogs';
import { hapticSuccess } from './haptics';
import { Choice, Field, Stepper } from './inputs';
import { fonts, space, useBidTheme } from './theme';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const unitLabels = { ft: `${UNIT_LABELS.ft.name} (${UNIT_LABELS.ft.length})`, m: `${UNIT_LABELS.m.name} (${UNIT_LABELS.m.length})` } as const;

const restoreMessage = (b: Backup): string => `This backup has ${plural(b.quotes.length, 'quote', 'quotes')} and ${plural(b.tombstones.length, 'deleted-draft number', 'deleted-draft numbers')}. Everything currently in PaintBid will be replaced. This cannot be undone.`;

/** Business details, quote prefix, terms, currency, unit and default coats. */
export function DetailsSection({ settings, run, busy, refresh }: { settings: Settings; run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const { p } = useBidTheme();
  const [s, setS] = useState(settings);
  const set = (patch: Partial<Settings>) => setS((v) => ({ ...v, ...patch }));
  const save = () => void run(async () => {
    await saveSettings(makeSettings({ ...s, setupDone: true }));
    hapticSuccess();
    await refresh();
    return 'Saved. These details appear on the quotes you share.';
  });
  return (
    <>
      <SectionLabel>Your business</SectionLabel>
      <Field label="Business name" icon="business" value={s.businessName} onChangeText={(businessName) => set({ businessName })} maxLength={80} placeholder="Shown on each quote" />
      <Field label="Business phone" icon="call" value={s.businessPhone} onChangeText={(businessPhone) => set({ businessPhone })} keyboardType="phone-pad" maxLength={40} />
      <Field label="Business address" icon="location" value={s.businessAddress} onChangeText={(businessAddress) => set({ businessAddress })} multiline maxLength={1000} />
      <Field label="Quote prefix" icon="number" value={s.prefix} onChangeText={(prefix) => set({ prefix: prefix.toUpperCase() })} autoCapitalize="characters" maxLength={6}
        help="New quotes only. Existing numbers keep theirs." />
      <Field label="Terms line" icon="note" value={s.terms} onChangeText={(terms) => set({ terms })} multiline maxLength={1000} placeholder="Shown at the end of each quote" />
      <Field label="Currency" icon="money" value={s.currency} onChangeText={(currency) => set({ currency: currency.toUpperCase() })} autoCapitalize="characters" maxLength={3} help="New quotes only. Three letters, such as USD" />
      <Choice label="Measure in" options={UNIT_SYSTEMS} value={s.unit} onChange={(unit) => set({ unit })} labels={unitLabels} help="New quotes only." />
      <View style={{ marginBottom: space.l }}>
        <Text style={{ color: p.ink, fontFamily: fonts.body, fontSize: 15, fontWeight: '600', marginBottom: space.s }}>Default coats</Text>
        <Stepper label="Default coats" value={s.defaultCoats} min={1} max={4} onChange={(defaultCoats) => set({ defaultCoats })} />
      </View>
      <Button label="Save details" icon="save" onPress={save} disabled={busy} />
    </>
  );
}

/** Export, backup, restore and delete-all. Restore and delete-all ask before anything changes; delete-all asks twice. */
export function RecordsSection({ run, busy, refresh }: { run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    if (!(await ask('Replace all quotes?', restoreMessage(backup), 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });
  const deleteAll = () => void run(async () => {
    if (!(await ask('Delete all data?', 'Every quote, room and deleted-draft record on this device will be removed. Files you exported elsewhere are not affected.', 'Continue'))) return null;
    if (!(await ask('Delete everything?', 'This is the last step. All quotes and your business details will be erased and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllRecords();
    await refresh();
    return 'All data was deleted from this device.';
  });
  return (
    <>
      <SectionLabel>Your data</SectionLabel>
      <Body muted>Your records stay on this device unless you share a file. Anonymous usage statistics are on until you turn them off in Settings.</Body>
      <Button kind="quiet" label="Export CSV" icon="exportTable" hint="Saves all quotes as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareQuotesCSV(), 'quote', 'quotes')}.`)} />
      <Button kind="quiet" label="Save backup" icon="backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore backup" icon="restore" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all data" icon="delete" disabled={busy} onPress={deleteAll} />
    </>
  );
}
