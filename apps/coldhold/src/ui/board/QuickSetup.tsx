import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { saveUnits } from '../../data/repository.ts';
import { FIRST_COUNTS, MAX_PER_PRESET, PRESET_KEYS, PRESETS, presetSuggestion, setupUnits, type Preset, type SetupCounts } from '../../domain/presets.ts';
import { newId } from '../../domain/text.ts';
import { applySuggestion, DEFAULT_INTERVAL_HOURS } from '../../domain/units.ts';
import { t, tn } from '../../i18n';
import { useHold } from '../../state/AppState';
import { Badge, Banner, Body, Button, Card } from '../components';
import { limitsText } from '../describe.ts';
import { Stepper } from '../forms';
import { hapticSuccess } from '../haptics.ts';
import { fonts, presetLook, space, useHoldTheme, useStacked } from '../theme.ts';
import { useRunner } from '../useRunner.ts';
import { Text } from '../Text';
import { useCount } from '../useCount.ts';

/**
 * First run: count the units in the kitchen and add them all at once. The limit each will get is written next to its
 * count, so tapping the button is the owner's confirmation; every unit can be edited afterwards.
 */
export function QuickSetup() {
  const { p } = useHoldTheme();
  const { scale, refresh } = useHold();
  const count = useCount();
  const [counts, setCounts] = useState<SetupCounts>(FIRST_COUNTS);
  const { busy, message, setMessage, run } = useRunner();
  const stacked = useStacked();
  const total = PRESETS.reduce((n, preset) => n + counts[preset], 0);
  const limits = (preset: Preset): string => {
    const { min, max } = applySuggestion(presetSuggestion(preset), scale);
    return limitsText({ minTenths: min, maxTenths: max }, scale);
  };
  const add = () => void run(async () => {
    await saveUnits(setupUnits(counts, scale, (preset) => t(PRESET_KEYS[preset]), () => newId('unit')));
    count('unit_added');
    hapticSuccess();
    await refresh();
    return null;
  });
  return (
    <View>
      {message ? <Banner tone="error" text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Card style={styles.card}>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{t('setup.title')}</Text>
          <Body muted>{t('setup.body')}</Body>
        </View>
        {PRESETS.map((preset) => (
          <View key={preset} style={[styles.row, stacked && styles.rowStacked]}>
            <Badge look={presetLook(p, preset)} size={44} />
            <View style={[styles.words, stacked && styles.wordsStacked]}>
              <Text style={[styles.name, { color: p.ink }]}>{t(PRESET_KEYS[preset])}</Text>
              <Text style={[styles.limit, { color: p.muted }]}>{limits(preset)}</Text>
            </View>
            <Stepper testID={`setup-${preset}`} label={t(PRESET_KEYS[preset])} value={counts[preset]} min={0} max={MAX_PER_PRESET} onChange={(n) => setCounts((c) => ({ ...c, [preset]: n }))} />
          </View>
        ))}
        <Button testID="setup-add" icon="add" label={tn('setup.add', total)} disabled={busy || total === 0} onPress={add} />
      </Card>
      <Text style={[styles.reference, { color: p.muted }]}>{`${t('suggest.caption')} ${t('setup.interval', { hours: DEFAULT_INTERVAL_HOURS })}`}</Text>
      <Button testID="setup-one" kind="quiet" icon="edit" label={t('setup.custom')} onPress={() => router.push('/unit-form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  intro: { gap: space.xs },
  title: { fontFamily: fonts.body, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  rowStacked: { flexWrap: 'wrap' },
  words: { flex: 1 },
  /** Wide enough to push the counter to its own line. */
  wordsStacked: { minWidth: '70%' },
  name: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24, fontWeight: '600' },
  limit: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  reference: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginHorizontal: space.s, marginBottom: space.l },
});
