import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { resetDatabase, saveSettings } from '../data/repository';
import { makeSettings, quoteTotals, UNIT_LABELS, UNIT_SYSTEMS, type Quote, type Settings, type UnitSystem } from '../domain/index.ts';
import { shareBackup } from '../services/files';
import { Banner, Button } from './components';
import { ask } from './dialogs';
import { money } from './format';
import { hapticSuccess } from './haptics';
import { Choice, Field } from './inputs';
import { RoomPictogram } from './RoomPictogram';
import { fonts, space, tabular, useBidTheme } from './theme';
import { useRunner } from './useRunner';

const unitLabels = { ft: 'Feet', m: 'Metres' } as const satisfies Record<UnitSystem, string>;

/** First run: business name and unit system, then the home screen. */
export function FirstRun({ settings, refresh }: { settings: Settings; refresh: () => Promise<void> }) {
  const { p } = useBidTheme();
  const [name, setName] = useState(settings.businessName);
  const [unit, setUnit] = useState<UnitSystem>(settings.unit);
  const { message, setMessage, busy, run } = useRunner();
  const start = () => void run(async () => {
    await saveSettings(makeSettings({ ...settings, businessName: name, unit, setupDone: true }));
    hapticSuccess();
    await refresh();
    return null;
  });
  return (
    <View style={[styles.first, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <RoomPictogram walls ceiling size={64} />
      <Text accessibilityRole="header" style={[styles.firstTitle, { color: p.ink }]}>Set up PaintBid</Text>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Field label="Business name" icon="business" value={name} onChangeText={setName} placeholder="Shown on your quotes" maxLength={80} />
      <Choice label="Measure in" options={UNIT_SYSTEMS} value={unit} onChange={setUnit} labels={unitLabels} help={`Areas show in ${UNIT_LABELS[unit].area}. Change it later in Settings.`} />
      <Button label="Start" icon="save" onPress={start} disabled={busy} accessibilityLabel="Save and start" />
    </View>
  );
}

/** The anchor above the fold: open quotes and, when they share a currency, their value. */
export function OpenSummary({ quotes }: { quotes: readonly Quote[] }) {
  const { p } = useBidTheme();
  const open = quotes.filter((q) => q.status === 'draft' || q.status === 'sent');
  const currencies = new Set(open.map((q) => q.currency));
  const value = open.length > 0 && currencies.size === 1
    ? money(open.reduce((sum, q) => sum + quoteTotals(q).totalMinor, 0), open[0]?.currency ?? 'USD') : null;
  return (
    <View accessible accessibilityLabel={`${open.length} open quotes${value ? `, worth ${value}` : ''}`} style={[styles.summary, { backgroundColor: p.well }]}>
      <Icon name="crafts" size={34} color={p.accent} />
      <View>
        <Text style={[styles.summaryLabel, { color: p.muted }]}>OPEN QUOTES</Text>
        <Text style={[styles.summaryFigure, tabular, { color: p.ink }]}>{value ?? String(open.length)}</Text>
      </View>
      {value ? <Text style={[styles.summaryCount, tabular, { color: p.muted }]}>{`${open.length} open`}</Text> : null}
    </View>
  );
}

/** Shown when the database cannot be opened: retry, try a backup, or reset after confirming. */
export function RecoveryCard({ error, refresh }: { error: string; refresh: () => Promise<void> }) {
  const { message, setMessage, busy, run } = useRunner();
  const reset = () => void run(async () => {
    if (!(await ask('Reset PaintBid data?', 'Save a backup first if you can. Resetting deletes every quote stored on this device and cannot be undone.', 'Continue'))) return null;
    if (!(await ask('Delete everything?', 'This is the last step. All quotes and settings will be erased.', 'Reset data'))) return null;
    await resetDatabase();
    await refresh();
    return 'PaintBid was reset.';
  });
  return (
    <View>
      <Banner tone="error" text={`Your quotes could not be opened: ${error}`} />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Button label="Try again" icon="restore" onPress={() => void run(async () => { await refresh(); return null; })} disabled={busy} />
      <Button kind="quiet" label="Save backup" icon="backup" onPress={() => void run(async () => { await shareBackup(); return null; })} disabled={busy} />
      <Button kind="danger" label="Reset data" icon="delete" onPress={reset} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  first: { borderWidth: 1, borderRadius: 14, padding: space.xl, marginBottom: space.l, gap: space.s },
  firstTitle: { fontFamily: fonts.heading, fontSize: 24, fontWeight: '800', marginVertical: space.s },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderRadius: 14, padding: space.l, marginBottom: space.l },
  summaryLabel: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  summaryFigure: { fontFamily: fonts.heading, fontSize: 34, fontWeight: '600' },
  summaryCount: { marginStart: 'auto', fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
});
