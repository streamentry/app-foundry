import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { resetDatabase, saveSettings } from '../data/repository';
import { DEFAULT_SETTINGS, makeSettings } from '../domain/index.ts';
import { shareDatabaseCopy } from '../services/recovery';
import { Banner, Button, Field } from './components';
import { hapticSuccess } from './haptics';
import { confirm } from './SettingsSections';
import { fonts, space, useWalkTheme } from './theme';
import { useRunner } from './useRunner';

/** Shown when the database cannot be opened. The owner can save a copy of the file before choosing to reset. */
export function Recovery({ error, refresh }: { error: string; refresh: () => Promise<void> }) {
  const { p } = useWalkTheme();
  const { message, busy, run } = useRunner();
  const reset = () => void run(async () => {
    if (!(await confirm('Reset BidWalk?', 'The unreadable database on this device will be deleted and BidWalk will start empty. Save a copy first if you want to keep it. This cannot be undone.', 'Reset'))) return null;
    await resetDatabase();
    await refresh();
    return null;
  });
  return (
    <View style={[styles.box, { backgroundColor: p.panel, borderColor: p.over }]}>
      <Banner tone="error" text={`Your records could not be opened: ${error}`} />
      <Text style={[styles.step, { color: p.ink }]}>Save a copy of the file first, then reset only if you must.</Text>
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Button kind="quiet" icon="restore" label="Try again" disabled={busy} onPress={() => void refresh()} />
      <Button kind="quiet" icon="backup" label="Save copy" accessibilityLabel="Save a copy of the database file" disabled={busy} onPress={() => void run(async () => { await shareDatabaseCopy(); return null; })} />
      <Button kind="danger" icon="delete" label="Reset" accessibilityLabel="Reset BidWalk and start empty" disabled={busy} onPress={reset} />
    </View>
  );
}

/** First run: ask only for the business name. It is optional and can be skipped by simply adding a bid. */
export function FirstRun({ refresh }: { refresh: () => Promise<void> }) {
  const { p } = useWalkTheme();
  const [name, setName] = useState('');
  const { message, busy, run } = useRunner();
  const save = () => void run(async () => {
    await saveSettings(makeSettings({ ...DEFAULT_SETTINGS, businessName: name }));
    hapticSuccess();
    await refresh();
    return null;
  });
  return (
    <View style={[styles.first, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Field icon="business" label="Business name" value={name} onChangeText={setName} placeholder="Shown on your PDFs" maxLength={80}
        help="Optional. Change it any time in Settings." returnKeyType="done" onSubmitEditing={save} />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Button kind="quiet" icon="save" label="Save name" disabled={busy || !name.trim()} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 16, padding: space.l, marginBottom: space.l },
  step: { fontFamily: fonts.body, fontSize: 16, marginBottom: space.s },
  first: { borderWidth: 1, borderRadius: 16, padding: space.l, marginBottom: space.l },
});
