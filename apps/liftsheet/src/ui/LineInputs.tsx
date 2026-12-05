import { StyleSheet, Text, View } from 'react-native';
import {
  deviceDecimalSeparator, formatCurrency, formatMinorForEdit, formatMinutes, formatQuantity, formatRatePercent, KIND_LABELS, LINE_KINDS,
  localizeNumberText, previewLineTotal, type EstimateLine, type LineFields, type LineKind, type Settings,
} from '../domain/index.ts';
import { Choice, Field } from './fields';
import { fonts, space, tabular, useLiftTheme } from './theme';

export const SEP = deviceDecimalSeparator();

/** Starting text for the form: an existing line's own numbers, or the shop's rate and markup for a new one. */
export function initialLineFields(base: Pick<LineFields, 'id' | 'inspectionId' | 'itemId' | 'position'>, line: EstimateLine | undefined, settings: Settings): LineFields {
  const kind = line?.kind ?? 'labor';
  return {
    ...base,
    description: line?.description ?? '',
    kind,
    hours: line && kind === 'labor' ? formatMinutes(line.minutes) : '',
    rate: line && kind === 'labor' ? formatMinorForEdit(line.rateMinor, SEP) : settings.laborRateMinor > 0 ? formatMinorForEdit(settings.laborRateMinor, SEP) : '',
    qty: line && kind === 'part' ? formatQuantity(line.qtyHundredths, SEP) : '1',
    amount: line && kind !== 'labor' ? formatMinorForEdit(line.unitMinor, SEP) : '',
    markup: line && kind === 'part' ? formatRatePercent(line.markupBps, SEP) : settings.defaultMarkupBps > 0 ? formatRatePercent(settings.defaultMarkupBps, SEP) : '',
  };
}

function KindFields({ f, set }: { f: LineFields; set: (patch: Partial<LineFields>) => void }) {
  if (f.kind === 'labor') {
    return (
      <>
        <Field label="Labor time (h:mm)" icon="timer" value={f.hours} onChangeText={(hours) => set({ hours })} placeholder="e.g. 1:30" keyboardType="numbers-and-punctuation" maxLength={6} />
        <Field label="Rate per hour" icon="money" value={f.rate} onChangeText={(rate) => set({ rate })} keyboardType="decimal-pad" placeholder={localizeNumberText('e.g. 120.00', SEP)} maxLength={14} />
      </>
    );
  }
  if (f.kind === 'part') {
    return (
      <>
        <Field label="Quantity" value={f.qty} onChangeText={(qty) => set({ qty })} keyboardType="decimal-pad" maxLength={10} />
        <Field label="Unit cost" icon="money" value={f.amount} onChangeText={(amount) => set({ amount })} keyboardType="decimal-pad" placeholder={localizeNumberText('e.g. 10.00', SEP)} maxLength={14} />
        <Field label="Markup (%)" icon="tag" value={f.markup} onChangeText={(markup) => set({ markup })} keyboardType="decimal-pad" placeholder={localizeNumberText('Optional, e.g. 25', SEP)} maxLength={6} />
      </>
    );
  }
  return <Field label="Amount" icon="money" value={f.amount} onChangeText={(amount) => set({ amount })} keyboardType="decimal-pad" placeholder={localizeNumberText('e.g. 35.00', SEP)} maxLength={14} />;
}

/** The line total as the user types: shows a dash until the numbers are valid, so nothing wrong is ever previewed. */
function Preview({ f, currency }: { f: LineFields; currency: string }) {
  const { p } = useLiftTheme();
  const total = previewLineTotal(f, SEP);
  return (
    <View accessible accessibilityLabel={total === null ? 'Line total not ready' : `Line total ${formatCurrency(total, currency)}`} style={[styles.preview, { backgroundColor: p.well }]}>
      <Text style={[styles.previewLabel, { color: p.muted }]}>LINE TOTAL</Text>
      <Text style={[styles.previewValue, tabular, { color: p.ink }]}>{total === null ? '—' : formatCurrency(total, currency)}</Text>
    </View>
  );
}

export function LineInputs({ f, set, currency }: { f: LineFields; set: (patch: Partial<LineFields>) => void; currency: string }) {
  return (
    <>
      <Choice<LineKind> label="Kind" options={LINE_KINDS} value={f.kind} onChange={(kind) => set({ kind })} labels={KIND_LABELS} />
      <Field label="Description" icon="note" value={f.description} onChangeText={(description) => set({ description })} placeholder="e.g. Front brake pads" maxLength={120} />
      <KindFields f={f} set={set} />
      <Preview f={f} currency={currency} />
    </>
  );
}

const styles = StyleSheet.create({
  preview: { borderRadius: 12, padding: space.m, marginBottom: space.l },
  previewLabel: { fontFamily: fonts.body, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  previewValue: { fontFamily: fonts.heading, fontSize: 28, fontWeight: '800' },
});
