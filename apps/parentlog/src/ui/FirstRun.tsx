import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { saveSettings } from '../data/repository';
import { parseSettingsForm, type DecimalSep, type Settings } from '../domain/index.ts';
import { ChildrenEditor } from './ChildrenEditor';
import { Banner, Button } from './components';
import { Field } from './fields';
import { hapticSuccess } from './haptics';
import { RADIUS, space, useLogTheme } from './theme';

/** First run: children's first names and the other parent's label. Both can be skipped. */
export function FirstRun({ settings, sep, onDone }: { settings: Settings; sep: DecimalSep; onDone: () => Promise<void> }) {
  const { p } = useLogTheme();
  const [label, setLabel] = useState(settings.otherParentLabel === 'Other parent' ? '' : settings.otherParentLabel);
  const [kids, setKids] = useState<string[]>([...settings.children]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  const finish = async (skip: boolean) => {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      await saveSettings(parseSettingsForm({
        setupDone: true, otherParentLabel: skip ? '' : label, children: skip ? [] : kids, graceMinutes: settings.graceMinutes,
        shareText: '', currency: settings.currency, sep,
      }));
      hapticSuccess();
      await onDone();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These details could not be saved.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <View>
      <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name="history" size={32} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>A quiet record</Text>
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field
        label="Other parent" icon="person" value={label} onChangeText={setLabel} placeholder="A name or label you choose"
        maxLength={30} autoCapitalize="words" help="Use a first name or a label. Nothing else is needed."
      />
      <ChildrenEditor value={kids} onChange={setKids} />
      <Button icon="save" label="Start" accessibilityLabel="Save and start" onPress={() => void finish(false)} disabled={busy} />
      <Button kind="quiet" icon="chevronRight" label="Skip" accessibilityLabel="Skip setup for now" onPress={() => void finish(true)} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.xl },
  disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '600' },
});
