import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveQuote } from '../src/data/repository';
import {
  addLine, formatMinorForEdit, lineAmount, laborLineFromMinutes, localizeNumberText, minutesFormula, newId, parseMinutes, parseMoney,
  suggestedMinutes,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { money } from '../src/ui/format';
import { useFormSave } from '../src/ui/useFormSave';

/** Stopping the visit timer: confirm the whole minutes and the hourly rate, then a labor line is added to the draft. */
export default function TimerConfirm() {
  const { quoteId } = useLocalSearchParams<{ quoteId: string }>();
  const { records, timer, clearTimer, sep } = useApp();
  const quote = records.quotes.find((q) => q.id === quoteId);
  const rateItem = records.priceItems.find((i) => i.kind === 'labor' && i.priceMinor !== null);
  const { error, setError, busy, save } = useFormSave();
  const [minutes, setMinutes] = useState(() => String(timer ? suggestedMinutes(timer.startedAt, Date.now()) : 1));
  const [rate, setRate] = useState(rateItem?.priceMinor != null ? formatMinorForEdit(rateItem.priceMinor, sep) : '');
  const [description, setDescription] = useState('Visit labor');

  if (!quote || quote.status !== 'draft' || timer?.quoteId !== quote.id) {
    return <Screen><Body>There is no running timer for this draft.</Body></Screen>;
  }

  const preview = (() => {
    try {
      const m = parseMinutes(minutes);
      const r = parseMoney(rate, sep);
      const base = minutesFormula(m);
      if (r === null) return base;
      const line = laborLineFromMinutes({ id: 'preview', minutes: m, ratePerHourMinor: r, description });
      return `${localizeNumberText(base, sep)} = ${money(lineAmount(line), records.settings.currency)}`;
    } catch {
      return null;
    }
  })();

  const submit = () => void save(async () => {
    const ratePerHourMinor = parseMoney(rate, sep);
    if (ratePerHourMinor === null) throw new RangeError('Enter your hourly rate (0 is allowed)');
    const line = laborLineFromMinutes({ id: newId('ln'), minutes: parseMinutes(minutes), ratePerHourMinor, description });
    await saveQuote(addLine(quote, line));
    await clearTimer();
  });

  const discard = async () => {
    if (!(await confirm('Discard this visit?', 'The timer stops and no line is added.', 'Discard'))) return;
    try {
      await clearTimer();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The timer could not be cleared.');
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Add labor" accessibilityLabel="Add the labor line to the quote" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Minutes on site" icon="timer" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={4} help="Check the minutes before they become a line." />
      <Field label="Hourly rate" icon="money" value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
      <Field label="Description" icon="note" value={description} onChangeText={setDescription} maxLength={120} />
      {preview ? <Body muted>{preview}</Body> : null}
      <Button kind="danger" icon="delete" label="Discard" accessibilityLabel="Discard this visit and add no line" onPress={() => void discard()} />
    </Screen>
  );
}
