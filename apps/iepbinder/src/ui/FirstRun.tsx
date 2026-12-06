import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { completeSetup } from '../data/repository';
import { CURRENCIES, MAX_NAME } from '../domain/index.ts';
import { useApp } from '../state/AppState';
import { Banner, Button } from './components';
import { Chip, Field } from './fields';
import { hapticSuccess } from './haptics';
import { RADIUS, SERIF, space, useBinderTheme } from './theme';

/** First run: the child's first name or initials and the currency for claims. Nothing else is asked. */
export function FirstRun({ onDone }: { onDone: () => Promise<void> }) {
  const { p } = useBinderTheme();
  const { setActiveChild } = useApp();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<string>('USD');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const guard = useRef(false);

  const save = async () => {
    if (guard.current) return;
    guard.current = true;
    setError(null);
    setBusy(true);
    try {
      const id = await completeSetup(name, currency);
      await setActiveChild(id);
      hapticSuccess();
      await onDone();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These details could not be saved.');
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.tabMeetings }]}>
          <Icon name="learning" size={32} color={p.ink} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Start your binder</Text>
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field
        label="Child"
        icon="person"
        value={name}
        onChangeText={setName}
        maxLength={MAX_NAME}
        autoCapitalize="words"
        placeholder="First name or initials"
        help="A first name or initials is enough. Add no student ID."
      />
      <Text style={[styles.label, { color: p.ink }]}>Currency for claims</Text>
      <View style={styles.chips}>
        {CURRENCIES.map((c) => <Chip key={c} label={c} on={c === currency} onPress={() => setCurrency(c)} />)}
      </View>
      <Button icon="save" label="Start" accessibilityLabel="Save and start the binder" onPress={() => void save()} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.xl },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 28, fontFamily: SERIF, fontWeight: '700' },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
});
