import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveSettings, saveTest } from '../data/repository';
import { newId, type Person } from '../domain/index.ts';
import { t } from '../i18n';
import { ChartGlyph } from './chart/ChartGlyph';
import { Banner, Button } from './components';
import { DecimalsChoice, TestFields, type Decimals } from './TestFields';
import { useRunner } from './useRunner';
import { space, useLabTheme } from './theme';

/** First run: add the first test (name and unit) or skip. Nothing else is asked. */
export function FirstRun({ person, onDone }: { person: Person | null; onDone: () => Promise<void> }) {
  const { p } = useLabTheme();
  const { message, setMessage, busy, run } = useRunner();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [decimals, setDecimals] = useState<Decimals>('1');

  const finish = (add: boolean) => void run(async () => {
    if (add && person) await saveTest({ id: newId('t'), personId: person.id, name, unit, low: null, high: null, decimals: Number(decimals) }, false);
    await saveSettings({ span: '1y', setupDone: true });
    await onDone();
    return null;
  });

  return (
    <View>
      <ChartGlyph />
      <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{t.addFirstTest}</Text>
      <Text style={[styles.sub, { color: p.muted }]}>{t.valuesStayOnDevice}</Text>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <TestFields name={name} onName={setName} unit={unit} onUnit={setUnit} showStarters />
      <DecimalsChoice value={decimals} onChange={setDecimals} locked={false} />
      <Button icon="add" label={t.addTest} accessibilityLabel={t.addThisTestSpoken} onPress={() => finish(true)} disabled={busy || !name.trim() || !person} />
      <Button kind="quiet" icon="chevronRight" label={t.skip} accessibilityLabel={t.skipSpoken} onPress={() => finish(false)} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700' },
  sub: { fontSize: 16, marginTop: space.xs, marginBottom: space.l },
});
