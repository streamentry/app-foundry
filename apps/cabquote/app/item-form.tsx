import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deletePriceItem, savePriceItem } from '../src/data/repository';
import { formatMinorForEdit, KIND_LABELS, LINE_KINDS, newId, parseItemForm, type LineKind } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Choice, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A price-book item: name, kind, unit and a price in cents. A price can stay empty until you set one. */
export default function ItemForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, sep } = useApp();
  const existing = id ? records.priceItems.find((i) => i.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<LineKind>(existing?.kind ?? 'labor');
  const [unit, setUnit] = useState(existing?.unit ?? 'hr');
  const [price, setPrice] = useState(existing?.priceMinor != null ? formatMinorForEdit(existing.priceMinor, sep) : '');

  const submit = () => void save(async () => {
    await savePriceItem(parseItemForm({ name, kind, unit, price }, existing?.id ?? newId('pi'), sep));
  });

  const remove = async () => {
    if (!existing) return;
    if (!(await confirm('Delete this item?', `${existing.name} leaves the price book. Quotes that used it are not changed.`, 'Delete'))) return;
    await save(async () => { await deletePriceItem(existing.id); });
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the price book item" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" icon="tag" value={name} onChangeText={setName} maxLength={60} autoFocus={!existing} />
      <Choice label="Kind" options={LINE_KINDS} labels={KIND_LABELS} value={kind} onChange={setKind} />
      <Field label="Unit" icon="number" value={unit} onChangeText={setUnit} maxLength={12} autoCapitalize="none" autoCorrect={false} />
      <Field label="Price" icon="money" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} help="Leave empty to set it when you add the line." />
      {existing ? <Button kind="danger" icon="delete" label="Delete item" accessibilityLabel="Delete this price book item" onPress={() => void remove()} /> : null}
    </Screen>
  );
}
