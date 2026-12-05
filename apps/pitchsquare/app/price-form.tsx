import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deletePriceItem, savePriceItems } from '../src/data/repository';
import {
  makePriceItem, MEASURE_LABELS, MEASURES_BY_UNIT, newId, nextPosition, UNIT_NAMES, UNITS, type Measure, type PriceUnit,
} from '../src/domain/model';
import { moneyBox, parseMoney } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { deviceDecimalSeparator } from '../src/domain/decimalInput';
const DEC = deviceDecimalSeparator();

export default function PriceForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { priceItems, settings, refresh } = useRecords();
  const existing = id ? priceItems.find((i) => i.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [unit, setUnit] = useState<PriceUnit>(existing?.unit ?? 'square');
  const [measure, setMeasure] = useState<Measure>(existing?.measure ?? 'squaresWaste');
  const [price, setPrice] = useState(moneyBox(existing?.priceCents ?? null, DEC));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const changeUnit = (u: PriceUnit) => {
    setUnit(u);
    if (!MEASURES_BY_UNIT[u].includes(measure)) setMeasure(MEASURES_BY_UNIT[u][0] ?? 'none');
  };

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      await savePriceItems([makePriceItem({
        id: existing?.id ?? newId('pi'), name, unit, measure, priceCents: parseMoney(price, DEC), position: existing?.position ?? nextPosition(priceItems),
      })]);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This item could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(`Delete ${existing.name}?`, 'Estimate lines already made from this item keep their own copy. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deletePriceItem(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This item could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add item'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" value={name} onChangeText={setName} placeholder="Shingles, drip edge, tear-off labour" maxLength={80} autoFocus={!existing} />
      <Choice label="Priced" options={UNITS} value={unit} onChange={changeUnit} labels={UNIT_NAMES} />
      <Choice label="Quantity comes from" options={MEASURES_BY_UNIT[unit]} value={measure} onChange={setMeasure} labels={MEASURE_LABELS}
        help="Fills the quantity on an estimate line from the measurements. You can always type a different quantity on the line." />
      <Field label={`Price ${UNIT_NAMES[unit]} (${settings.currency})`} value={price} onChangeText={setPrice} keyboardType="decimal-pad" maxLength={14}
        placeholder="Leave empty if not priced yet" help="Your own price. PitchSquare does not supply supplier prices." />
      {!price.trim() ? <Body muted>Without a price, a line made from this item counts as zero and is marked as having no price.</Body> : null}
      {existing ? <Button kind="danger" label="Delete item" onPress={remove} /> : null}
    </Screen>
  );
}
