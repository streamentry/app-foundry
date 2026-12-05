import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveQuote } from '../src/data/repository';
import {
  addLine, formatMinorForEdit, formatQuantity, KIND_LABELS, LINE_KINDS, lineFormula, localizeNumberText, MAX_QTY_HUNDREDTHS, newId, parseLineForm, parseMoney,
  parseQuantity, removeLine, replaceLine, type LineKind,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Choice, Field, Stepper } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A quote line: kind, description, quantity with a stepper, unit and unit price. The formula shows as you type. */
export default function LineForm() {
  const { quoteId, id, itemId } = useLocalSearchParams<{ quoteId: string; id?: string; itemId?: string }>();
  const { records, sep } = useApp();
  const quote = records.quotes.find((q) => q.id === quoteId);
  const existing = id ? quote?.lines.find((l) => l.id === id) : undefined;
  const item = itemId ? records.priceItems.find((i) => i.id === itemId) : undefined;
  const { error, setError, busy, save } = useFormSave();

  const [kind, setKind] = useState<LineKind>(existing?.kind ?? item?.kind ?? 'labor');
  const [description, setDescription] = useState(existing?.description ?? item?.name ?? '');
  const [qty, setQty] = useState(existing ? formatQuantity(existing.qtyHundredths, sep) : formatQuantity(100, sep));
  const [unit, setUnit] = useState(existing?.unit ?? item?.unit ?? (kind === 'labor' ? 'hr' : 'ea'));
  const [price, setPrice] = useState(existing ? formatMinorForEdit(existing.unitPriceMinor, sep) : item?.priceMinor != null ? formatMinorForEdit(item.priceMinor, sep) : '');

  if (!quote || quote.status !== 'draft') {
    return <Screen><Body>Only a draft quote can be changed. Make a copy to start a new one.</Body></Screen>;
  }

  const form = { kind, description, qty, unit, price };
  const preview = (() => {
    try {
      return localizeNumberText(lineFormula(parseLineForm(form, 'preview', sep)), sep);
    } catch {
      return null;
    }
  })();

  const step = (direction: 1 | -1) => {
    let current = 0;
    try { current = parseQuantity(qty, sep); } catch { current = 0; }
    const size = unit.trim().toLowerCase() === 'hr' ? 25 : 100;
    const minimum = size === 25 ? 25 : 1;
    const next = Math.min(MAX_QTY_HUNDREDTHS, Math.max(minimum, current + direction * size));
    setQty(formatQuantity(next, sep));
  };

  const submit = () => void save(async () => {
    const line = parseLineForm(form, existing?.id ?? newId('ln'), sep);
    await saveQuote(existing ? replaceLine(quote, line) : addLine(quote, line));
  });

  const remove = async () => {
    if (!existing) return;
    if (!(await confirm('Remove this line?', `${existing.description} comes off the quote.`, 'Remove'))) return;
    await save(async () => { await saveQuote(removeLine(quote, existing.id)); });
  };

  const priceError = price.trim() && (() => { try { parseMoney(price, sep); return null; } catch (e: unknown) { return e instanceof Error ? e.message : null; } })();

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Add line'} accessibilityLabel={existing ? 'Save line' : 'Add the line to the quote'} onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Choice label="Kind" options={LINE_KINDS} labels={KIND_LABELS} value={kind} onChange={setKind} />
      <Field label="Description" icon="note" value={description} onChangeText={setDescription} maxLength={120} autoFocus={!existing && !item} />
      <Stepper label="Quantity" value={qty} onChange={setQty} onStep={step} unit={unit || 'ea'} />
      <Field label="Unit" icon="tag" value={unit} onChangeText={setUnit} maxLength={12} autoCapitalize="none" autoCorrect={false} help="hr, ea, ft, m, lb" />
      <Field label="Unit price" icon="money" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} error={priceError || null} />
      {preview ? <Body muted>{preview}</Body> : null}
      {existing ? <Button kind="danger" icon="delete" label="Remove line" accessibilityLabel="Remove this line from the quote" onPress={() => void remove()} /> : null}
    </Screen>
  );
}
