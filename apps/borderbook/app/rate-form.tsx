import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteRate, saveRate } from '../src/data/repository';
import { formatRate, makeRate, parseRateMicros, parseWholeNumber } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

export default function RateForm() {
  const params = useLocalSearchParams<{ year?: string; currency?: string }>();
  const { records, today, sep } = useApp();
  const home = records.settings.homeCurrency;
  const existing = records.rates.find((r) => String(r.year) === params.year && r.currency === params.currency);
  const [year, setYear] = useState(params.year ?? today.slice(0, 4));
  const [currency, setCurrency] = useState(existing?.currency ?? '');
  const [rate, setRate] = useState(existing ? formatRate(existing.rateMicros, sep) : '');
  const { error, setError, busy, save } = useFormSave();

  const submit = () => {
    try {
      const next = makeRate({ year: parseWholeNumber(year, 'The year'), currency: currency.trim().toUpperCase(), rateMicros: parseRateMicros(rate) });
      void save(async () => { await saveRate(next); }, 'This rate could not be saved.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This rate cannot be saved.');
    }
  };

  const remove = async () => {
    if (!existing) return;
    if (await confirm('Delete this rate?', `The ${existing.year} rate for ${existing.currency} will be removed.`, 'Delete')) {
      await save(() => deleteRate(existing.year, existing.currency), 'This rate could not be deleted.');
    }
  };

  const code = currency.trim().toUpperCase() || 'EUR';
  return (
    <Screen footer={<Button icon="save" label="Save rate" accessibilityLabel="Save this exchange rate" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Year" icon="calendar" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} editable={!existing} />
      <Field
        label="Currency"
        icon="money"
        value={currency}
        onChangeText={(t) => setCurrency(t.toUpperCase())}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!existing}
        help="The currency of the account, such as EUR."
      />
      <Field label={`${home} for 1 ${code}`} icon="swap" value={rate} onChangeText={setRate} keyboardType="decimal-pad" maxLength={14} help="You set this. Up to 6 decimals, for example 1.0842." />
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this rate" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
