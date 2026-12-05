import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteLine, saveLine } from '../src/data/repository';
import { lineFromItem, lineResult } from '../src/domain/estimate';
import {
  makeLine, MEASURE_LABELS, MEASURES_BY_UNIT, newId, nextPosition, UNIT_NAMES, UNITS, type Measure, type PriceItem, type PriceUnit,
} from '../src/domain/model';
import { formatCenti, moneyBox, parseMoney, parseQuantity, quantityBox } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { MIN_TARGET, RADIUS, space, usePitchTheme } from '../src/ui/theme';
import { deviceDecimalSeparator } from '../src/domain/decimalInput';
const DEC = deviceDecimalSeparator();

function ItemPicker({ items, onPick }: { items: readonly PriceItem[]; onPick: (i: PriceItem) => void }) {
  const { p } = usePitchTheme();
  if (items.length === 0) {
    return <Body muted>Your price list is empty. Add items there, or type a custom line below.</Body>;
  }
  return (
    <View style={styles.chips}>
      {items.map((i) => (
        <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={`Copy ${i.name} from the price list`} onPress={() => onPick(i)}
          style={[styles.chip, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Text style={[styles.chipText, { color: p.ink }]}>{i.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function LineForm() {
  const { jobId, id } = useLocalSearchParams<{ jobId: string; id?: string }>();
  const { summaries, lines, priceItems, settings, refresh } = useRecords();
  const summary = summaries.find((s) => s.job.id === jobId);
  const existing = id ? lines.find((l) => l.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [unit, setUnit] = useState<PriceUnit>(existing?.unit ?? 'square');
  const [measure, setMeasure] = useState<Measure>(existing?.measure ?? 'squaresWaste');
  const [price, setPrice] = useState(moneyBox(existing?.unitPriceCents ?? null, DEC));
  const [qty, setQty] = useState(existing?.qtyCenti === null || !existing ? '' : quantityBox(existing.qtyCenti, DEC));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pick = (item: PriceItem) => {
    const copy = lineFromItem(item, 'draft', jobId ?? '', 0);
    setName(copy.name);
    setUnit(copy.unit);
    setMeasure(copy.measure);
    setPrice(moneyBox(copy.unitPriceCents, DEC));
  };
  const changeUnit = (u: PriceUnit) => {
    setUnit(u);
    if (!MEASURES_BY_UNIT[u].includes(measure)) setMeasure(MEASURES_BY_UNIT[u][0] ?? 'none');
  };

  const save = async () => {
    setError(null);
    if (!summary) { setError('This job is no longer here.'); return; }
    try {
      setSaving(true);
      await saveLine(makeLine({
        id: existing?.id ?? newId('ln'), jobId: summary.job.id, name, unit, measure, unitPriceCents: parseMoney(price, DEC),
        qtyCenti: parseQuantity(qty, DEC), position: existing?.position ?? nextPosition(summary.lines),
      }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This line could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(`Delete ${existing.name}?`, 'This removes the line from the estimate. Your price list is not changed. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteLine(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This line could not be deleted.');
          }
        },
      },
    ]);
  };

  const measured = summary ? lineResult({ id: 'x', jobId: jobId ?? '', name: 'x', unit, measure, unitPriceCents: null, qtyCenti: null, position: 0 }, summary.roof) : null;
  const measuredText = measure === 'none' || !measured ? 'Nothing is measured for this source. Type the quantity.' : `Measured: ${formatCenti(measured.qtyCenti)} ${UNIT_NAMES[unit]}`;

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add line'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {!existing ? (
        <>
          <SectionLabel>Copy from your price list</SectionLabel>
          <ItemPicker items={priceItems} onPick={pick} />
          <SectionLabel>Line details</SectionLabel>
        </>
      ) : null}
      <Field label="Name" value={name} onChangeText={setName} placeholder="Shingles, labour, permit" maxLength={80} />
      <Choice label="Priced" options={UNITS} value={unit} onChange={changeUnit} labels={UNIT_NAMES} />
      <Choice label="Quantity comes from" options={MEASURES_BY_UNIT[unit]} value={measure} onChange={setMeasure} labels={MEASURE_LABELS}
        help={measuredText} />
      <Field label={`Price ${UNIT_NAMES[unit]} (${settings.currency})`} value={price} onChangeText={setPrice} keyboardType="decimal-pad" maxLength={14}
        placeholder="Leave empty if not priced yet" help="Copied from the price list when the line is added. Editing it here changes only this estimate." />
      <Field label="Quantity override (optional)" value={qty} onChangeText={setQty} keyboardType="decimal-pad" maxLength={12}
        help={`Leave empty to use the measured quantity. Typed quantities are kept even if the measurements change.`} />
      {existing ? <Button kind="danger" label="Delete line" onPress={remove} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.m },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS },
  chipText: { fontSize: 15, fontWeight: '600' },
});
