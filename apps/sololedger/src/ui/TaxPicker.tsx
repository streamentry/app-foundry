import { StyleSheet, Text, View } from 'react-native';
import { formatRateDisplay, TAX_MODES, TAX_MODE_LABELS, type DecimalSep, type TaxMode, type TaxRate } from '../domain/index.ts';
import { Chip } from './fields';
import { space, useLedgerTheme } from './theme';

export interface RateChoice { readonly key: string; readonly label: string; readonly bps: number }

/** The choices: No tax, then each saved rate, then a one-off for an old entry whose rate is no longer saved. */
export function rateChoices(rates: readonly TaxRate[], sep: DecimalSep, currentBps: number | null): readonly RateChoice[] {
  const choices: RateChoice[] = [
    { key: 'none', label: 'No tax', bps: 0 },
    ...rates.filter((r) => r.bps > 0).map((r) => ({ key: r.id, label: `${r.name} ${formatRateDisplay(r.bps, sep)}`, bps: r.bps })),
  ];
  const zero = rates.filter((r) => r.bps === 0).map((r) => ({ key: r.id, label: r.name, bps: 0 }));
  const all = [...choices, ...zero];
  if (currentBps !== null && currentBps > 0 && !all.some((c) => c.bps === currentBps)) {
    all.push({ key: 'entry', label: `${formatRateDisplay(currentBps, sep)} (this entry)`, bps: currentBps });
  }
  return all;
}

/** Rate chips from the owner's saved rates, and the includes/excludes choice once a rate above zero is picked. */
export function TaxPicker({ choices, rateKey, onRate, mode, onMode }: {
  choices: readonly RateChoice[]; rateKey: string; onRate: (c: RateChoice) => void; mode: TaxMode; onMode: (m: TaxMode) => void;
}) {
  const { p } = useLedgerTheme();
  const picked = choices.find((c) => c.key === rateKey);
  return (
    <View style={styles.field}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tax rate">
        <Text style={[styles.label, { color: p.ink }]}>Tax rate</Text>
        <View style={styles.chips}>
          {choices.map((c) => <Chip key={c.key} icon="tag" label={c.label} on={c.key === rateKey} onPress={() => onRate(c)} />)}
        </View>
      </View>
      {picked && picked.bps > 0 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Amount type" style={styles.mode}>
          <Text style={[styles.label, { color: p.ink }]}>Amount type</Text>
          <View style={styles.chips}>
            {TAX_MODES.map((m) => <Chip key={m} label={TAX_MODE_LABELS[m]} on={m === mode} onPress={() => onMode(m)} />)}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  mode: { marginTop: space.l },
});
