import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { errorText } from '../domain/index.ts';
import { t } from '../i18n';
import { resetDatabase } from '../data/repository';
import { shareRawCopy } from '../services/files';
import { Banner, Body, Button } from './components';
import { confirm } from './confirm';
import { RADIUS, space, useLabTheme } from './theme';

/** Shown when the records cannot be opened. Offers a raw copy before any reset, and asks twice before resetting. */
export function ErrorRecovery({ message, onReset }: { message: string; onReset: () => Promise<void> }) {
  const { p } = useLabTheme();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);
    setNotice(null);
    try {
      setNotice(await task());
    } catch (e: unknown) {
      setNotice(errorText(e, t, t.somethingWentWrong));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => void run(async () => {
    if (!(await confirm(t.resetTitle, t.resetMessage, t.continueLabel))) return null;
    if (!(await confirm(t.eraseEverythingTitle, t.lastStepIrreversible, t.eraseEverythingAction))) return t.nothingErased;
    await resetDatabase();
    await onReset();
    return null;
  });

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Icon name="warning" size={32} color={p.outside} />
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{t.recordsCannotOpen}</Text>
      </View>
      <Body muted>{message}</Body>
      {notice ? <Banner text={notice} onDismiss={() => setNotice(null)} /> : null}
      <Button icon="backup" label={t.saveCopy} accessibilityLabel={t.saveCopySpoken} hint={t.opensShareSheet} onPress={() => void run(async () => { await shareRawCopy(); return null; })} disabled={busy} />
      <Button kind="danger" icon="delete" label={t.reset} accessibilityLabel={t.resetSpoken} onPress={reset} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.l },
  title: { flex: 1, fontSize: 22, fontWeight: '700' },
});
