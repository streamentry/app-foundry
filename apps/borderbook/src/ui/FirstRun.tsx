import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { saveSettings } from '../data/repository';
import type { Settings } from '../domain/index.ts';
import { Banner, Body, Button } from './components';
import { hapticSuccess } from './haptics';
import { RADIUS, serif, space, useBorderTheme } from './theme';

/** First run: rules are entered by the person. Add one now, or skip and add trips first. */
export function FirstRun({ settings, onDone }: { settings: Settings; onDone: () => Promise<void> }) {
  const { p } = useBorderTheme();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const finish = async (addRule: boolean) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      await saveSettings({ ...settings, setupDone: true });
      hapticSuccess();
      await onDone();
      if (addRule) router.push('/rule-form');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      busy.current = false;
    }
  };

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name="gauge" size={32} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[serif, styles.title, { color: p.ink }]}>You set the rules</Text>
      </View>
      <Body>BorderBook ships no limits. Enter each one you track: its places, days and window.</Body>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Button icon="add" label="Add a rule" accessibilityLabel="Add your first rule" onPress={() => void finish(true)} />
      <Button kind="quiet" icon="chevronRight" label="Skip" accessibilityLabel="Skip for now and add trips first" onPress={() => void finish(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.l },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '700' },
});
