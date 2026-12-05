import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { completeFirstRun } from '../data/repository';
import { newId, parseRecipientForm, parseSettingsForm } from '../domain/index.ts';
import { Banner, Button } from './components';
import { Field } from './fields';
import { hapticSuccess } from './haptics';
import { RADIUS, space, useLedgerTheme } from './theme';

/** First run: one first name (or none) and a currency. Everything else can wait. */
export function FirstRun({ onDone }: { onDone: () => Promise<void> }) {
  const { p } = useLedgerTheme();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const save = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      const settings = parseSettingsForm(currency, true);
      const person = name.trim() ? parseRecipientForm(newId('r'), name) : null;
      await completeFirstRun(settings, person);
      hapticSuccess();
      await onDone();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These details could not be saved.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name="receipt" size={32} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Who is the paperwork for?</Text>
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field
        label="First name"
        icon="person"
        value={name}
        onChangeText={setName}
        maxLength={40}
        autoCapitalize="words"
        help="A first name or initials is enough. Skip it if you like."
      />
      <Field label="Currency code" icon="coins" value={currency} onChangeText={setCurrency} maxLength={3} autoCapitalize="characters" autoCorrect={false} help="Three letters, like USD." />
      <Button icon="save" label="Start" accessibilityLabel="Save and start" onPress={() => void save()} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.xl },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '700' },
});
