import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { resetDatabase } from '../data/repository';
import { shareRawCopy } from '../services/files';
import { Banner, Body, Button } from './components';
import { confirm } from './confirm';
import { RADIUS, space, useLedgerTheme } from './theme';

/** Shown when the records cannot be opened. Offers a raw copy before any reset, and asks twice before resetting. */
export function ErrorRecovery({ message, onReset }: { message: string; onReset: () => Promise<void> }) {
  const { p } = useLedgerTheme();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);
    setNotice(null);
    try {
      setNotice(await task());
    } catch (e: unknown) {
      setNotice(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => void run(async () => {
    if (!(await confirm('Reset SoloLedger?', 'Every record on this device will be erased. Save a raw copy first if you can.', 'Continue'))) return null;
    if (!(await confirm('Erase everything?', 'This is the last step and it cannot be undone.', 'Erase everything'))) return 'Nothing was erased.';
    await resetDatabase();
    await onReset();
    return null;
  });

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Icon name="warning" size={32} color={p.expense} />
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Your records cannot be opened</Text>
      </View>
      <Body muted>{message}</Body>
      {notice ? <Banner text={notice} onDismiss={() => setNotice(null)} /> : null}
      <Button icon="backup" label="Save copy" accessibilityLabel="Save a raw copy of the records" hint="Opens the share sheet" onPress={() => void run(async () => { await shareRawCopy(); return null; })} disabled={busy} />
      <Button kind="danger" icon="delete" label="Reset" accessibilityLabel="Reset SoloLedger and erase all records" onPress={reset} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.l },
  title: { flex: 1, fontSize: 22, fontWeight: '700' },
});
