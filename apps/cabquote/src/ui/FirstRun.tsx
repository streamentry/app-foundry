import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { saveSettings } from '../data/repository';
import { normalizePrefix, parseSettingsForm, type Settings } from '../domain/index.ts';
import { Banner, Button } from './components';
import { Field } from './fields';
import { hapticSuccess } from './haptics';
import { RADIUS, space, useCabTheme } from './theme';

/** First run: the business name and invoice prefix, then the first quote. Everything else can wait. */
export function FirstRun({ settings, onDone }: { settings: Settings; onDone: () => Promise<void> }) {
  const { p } = useCabTheme();
  const [name, setName] = useState(settings.businessName);
  const [prefix, setPrefix] = useState(settings.invoicePrefix);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError(null);
    setBusy(true);
    try {
      if (!name.trim()) throw new RangeError('Enter your business name');
      normalizePrefix(prefix);
      await saveSettings(parseSettingsForm({ ...settings, businessName: name, invoicePrefix: prefix }, true));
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
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name="receipt" size={32} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Set up your business</Text>
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Business name" icon="business" value={name} onChangeText={setName} placeholder="Shown on quotes and invoices" maxLength={80} autoCapitalize="words" />
      <Field
        label="Invoice prefix"
        icon="number"
        value={prefix}
        onChangeText={setPrefix}
        maxLength={6}
        autoCapitalize="characters"
        autoCorrect={false}
        help="Invoices read like INV-0001. Numbers are never reused."
      />
      <Button icon="save" label="Start" accessibilityLabel="Save and start" onPress={() => void save()} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.xl },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '700' },
});
