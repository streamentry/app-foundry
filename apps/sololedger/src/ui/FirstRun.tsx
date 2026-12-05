import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { completeSetup } from '../data/repository';
import { MONTH_NAMES, newId, parseRateForm, parseSettingsForm, type Settings } from '../domain/index.ts';
import { Banner, Button } from './components';
import { Chip, Field } from './fields';
import { hapticSuccess } from './haptics';
import { useApp } from '../state/AppState';
import { RADIUS, space, useLedgerTheme } from './theme';

const COMMON_CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'NZD'] as const;

/** First run: currency and the quarter start month, then an optional first tax rate. Everything else can wait. */
export function FirstRun({ settings, onDone }: { settings: Settings; onDone: () => Promise<void> }) {
  const { p } = useLedgerTheme();
  const { sep } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({ businessName: settings.businessName, currency: settings.currency, fiscalStartMonth: settings.fiscalStartMonth });
  const [rateName, setRateName] = useState('');
  const [percent, setPercent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const next = () => {
    setError(null);
    try {
      parseSettingsForm({ ...settings, ...form }, false);
      setStep(2);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These details could not be used.');
    }
  };

  const finish = async (withRate: boolean) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const rate = withRate ? parseRateForm({ name: rateName, percent }, newId('r'), sep, []) : null;
      await completeSetup(parseSettingsForm({ ...settings, ...form }, true), rate);
      hapticSuccess();
      await onDone();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These details could not be saved.');
      setBusy(false);
    }
  };

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}><Icon name={step === 1 ? 'receipt' : 'tag'} size={32} color={p.accent} /></View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{step === 1 ? 'Set up your ledger' : 'Add your first tax rate'}</Text>
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {step === 1 ? (
        <>
          <Field label="Business name" icon="business" value={form.businessName} onChangeText={(businessName) => setForm((f) => ({ ...f, businessName }))} maxLength={80} autoCapitalize="words" placeholder="Optional" />
          <CurrencyPick value={form.currency} onChange={(currency) => setForm((f) => ({ ...f, currency }))} />
          <MonthPick value={form.fiscalStartMonth} onChange={(fiscalStartMonth) => setForm((f) => ({ ...f, fiscalStartMonth }))} />
          <Button icon="chevronRight" label="Next" accessibilityLabel="Continue to tax rate" onPress={next} />
        </>
      ) : (
        <>
          <Field label="Rate name" icon="tag" value={rateName} onChangeText={setRateName} maxLength={40} placeholder="Standard" help="You set this. No rates come with the app." />
          <Field label="Percent" icon="number" value={percent} onChangeText={setPercent} keyboardType="decimal-pad" maxLength={6} placeholder="20" help="0 is always available without a saved rate." />
          <Button icon="save" label="Save rate" accessibilityLabel="Save the rate and start" onPress={() => void finish(true)} disabled={busy} />
          <Button kind="quiet" icon="chevronRight" label="Skip" accessibilityLabel="Skip adding a rate and start" onPress={() => void finish(false)} disabled={busy} />
        </>
      )}
    </View>
  );
}

export function CurrencyPick({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.pick}>
      <Text style={[styles.label, { color: p.ink }]}>Currency</Text>
      <View style={styles.chips}>
        {COMMON_CURRENCIES.map((c) => <Chip key={c} label={c} on={value === c} onPress={() => onChange(c)} />)}
      </View>
      <Field label="Currency code" icon="coins" value={value} onChangeText={(v) => onChange(v.toUpperCase())} maxLength={3} autoCapitalize="characters" autoCorrect={false} help="Three letters, like USD." />
    </View>
  );
}

export function MonthPick({ value, onChange, locked = false }: { value: number; onChange: (v: number) => void; locked?: boolean }) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.pick} accessibilityRole="radiogroup" accessibilityLabel="Quarter 1 starts in">
      <Text style={[styles.label, { color: p.ink }]}>Quarter 1 starts in</Text>
      <View style={styles.chips}>
        {MONTH_NAMES.map((name, i) => (
          <Chip key={name} label={name.slice(0, 3)} hint={name} on={value === i + 1} disabled={locked} onPress={() => { if (!locked) onChange(i + 1); }} />
        ))}
      </View>
      <Text style={[styles.help, { color: p.muted }]}>{locked ? 'Locked once a quarter has been closed.' : 'January for calendar quarters, or your own year start.'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.xl },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '700' },
  pick: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.m },
  help: { fontSize: 14, lineHeight: 20 },
});
