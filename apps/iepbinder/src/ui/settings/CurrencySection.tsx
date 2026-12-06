import { StyleSheet, View } from 'react-native';
import { saveSettings } from '../../data/repository';
import { CURRENCIES, type Settings } from '../../domain/index.ts';
import { Body, SectionLabel } from '../components';
import { Chip } from '../fields';
import { space } from '../theme';

type Run = (task: () => Promise<string | null>) => Promise<void>;

/** Currency for claims. It is locked once a claim exists so totals never mix currencies. */
export function CurrencySection({ settings, locked, run, busy, refresh }: {
  settings: Settings; locked: boolean; run: Run; busy: boolean; refresh: () => Promise<void>;
}) {
  const pick = (currency: string) => {
    if (busy || locked || currency === settings.currency) return;
    void run(async () => {
      await saveSettings({ ...settings, currency });
      await refresh();
      return `Currency is now ${currency}.`;
    });
  };
  return (
    <>
      <SectionLabel icon="coins">Currency</SectionLabel>
      <View accessibilityRole="radiogroup" accessibilityLabel="Currency for claims" style={styles.chips}>
        {CURRENCIES.map((c) => <Chip key={c} label={c} on={c === settings.currency} onPress={() => pick(c)} />)}
      </View>
      <Body muted>{locked ? 'Locked once you have claims, so totals never mix currencies.' : 'Used for every claim amount.'}</Body>
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.s },
});
