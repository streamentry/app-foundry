import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { finishSetup } from '../data/repository';
import { cleanCode, makeSettings, newId, RULE_SOURCE, type ServiceLabel } from '../domain/index.ts';
import { Banner, Body, Button, SectionLabel } from './components';
import { Choice, Field } from './fields';
import { hapticSuccess } from './haptics';
import { mono, RADIUS, space, useUnitTheme } from './theme';

interface Draft { readonly key: string; readonly code: string; readonly timed: 'timed' | 'untimed' }

const blank = (): Draft => ({ key: newId('d'), code: '', timed: 'timed' });
const TIMED_LABELS = { timed: 'Timed', untimed: 'Untimed' } as const;

/** First run: the 8-minute rule once, then up to three service labels and the currency. */
export function FirstRun({ onDone }: { onDone: () => Promise<void> }) {
  const { p } = useUnitTheme();
  const [drafts, setDrafts] = useState<readonly Draft[]>([blank()]);
  const [currency, setCurrency] = useState('USD');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: string, patch: Partial<Draft>) => setDrafts((all) => all.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const filled = drafts.filter((d) => d.code.trim());
      if (filled.length === 0) throw new RangeError('Add at least one service code');
      const labels: ServiceLabel[] = filled.map((d) => ({ id: newId('l'), code: cleanCode(d.code), timed: d.timed === 'timed' }));
      if (new Set(labels.map((l) => l.code.toLowerCase())).size !== labels.length) throw new RangeError('Each service code must be different');
      makeSettings({ currency, setupDone: true });
      await finishSetup(labels, currency);
      hapticSuccess();
      await onDone();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These details could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}><Icon name="timer" size={32} color={p.accent} /></View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Set up your services</Text>
      </View>
      <View style={[styles.rule, { backgroundColor: p.well }]}>
        <Text style={[styles.ruleLine, mono, { color: p.ink }]}>units = floor((minutes + 7) / 15)</Text>
        <Text style={[styles.ruleNote, { color: p.muted }]}>{RULE_SOURCE}</Text>
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <SectionLabel icon="list">Your service codes</SectionLabel>
      {drafts.map((d, i) => (
        <View key={d.key}>
          <Field label={`Service ${i + 1}`} icon="tag" value={d.code} onChangeText={(v) => set(d.key, { code: v })} maxLength={24} autoCorrect={false} placeholder="Your own code or name" />
          <Choice label="Counts by" options={['timed', 'untimed'] as const} value={d.timed} onChange={(v) => set(d.key, { timed: v })} labels={TIMED_LABELS} />
        </View>
      ))}
      {drafts.length < 3 ? <Button kind="quiet" icon="add" label="Add service" accessibilityLabel="Add another service" onPress={() => setDrafts((all) => [...all, blank()])} /> : null}
      <Field label="Currency code" icon="coins" value={currency} onChangeText={setCurrency} maxLength={3} autoCapitalize="characters" autoCorrect={false} help="For claim amounts. Three letters, like USD." />
      <Body muted>Arithmetic and records only. Not billing advice.</Body>
      <Button icon="save" label="Start" accessibilityLabel="Save and start" onPress={() => void save()} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.l },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '700' },
  rule: { borderRadius: RADIUS.chip, padding: space.m, gap: 6, marginBottom: space.s },
  ruleLine: { fontSize: 16, fontWeight: '600' },
  ruleNote: { fontSize: 13, lineHeight: 18 },
});
