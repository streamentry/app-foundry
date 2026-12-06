import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { createQuote, saveQuote } from '../src/data/repository';
import {
  editDraft, localizeNumberText, newId, parseQuoteFields, quoteToFields, UNIT_LABELS, UNIT_SYSTEMS,
  type QuoteFields, type Quote,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { Choice, Field } from '../src/ui/inputs';

const unitLabels = { ft: `${UNIT_LABELS.ft.name} (${UNIT_LABELS.ft.length})`, m: `${UNIT_LABELS.m.name} (${UNIT_LABELS.m.length})` } as const;

function initialFields(existing: Quote | undefined, currency: string, unit: QuoteFields['unit'], sep: '.' | ','): QuoteFields {
  return existing
    ? quoteToFields(existing, sep)
    : { customerName: '', phone: '', address: '', currency, unit, discount: '', taxPercent: '' };
}

export default function QuoteForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { quotes, settings, today, sep, refresh } = useRecords();
  const existing = id ? quotes.find((q) => q.id === id) : undefined;
  const [f, setF] = useState<QuoteFields>(() => initialFields(existing, settings.currency, settings.unit, sep));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<QuoteFields>) => setF((v) => ({ ...v, ...patch }));
  const locked = (existing?.rooms.length ?? 0) > 0;

  if (id && !existing) return <Screen><Body>This quote no longer exists.</Body></Screen>;
  if (existing && existing.status !== 'draft') return <Screen><Body>Only a draft can be edited. Duplicate the quote to change it.</Body></Screen>;

  const submit = async () => {
    setError(null);
    setSaving(true);
    try {
      const header = parseQuoteFields(f, sep);
      if (existing) {
        await saveQuote(editDraft(existing, header));
        hapticSuccess();
        await refresh();
        router.back();
        return;
      }
      const created = await createQuote({
        id: newId('quote'), ...header, laborMode: false, hourlyRateMinor: settings.hourlyRateMinor,
        rates: settings.rates, paint: settings.paint, rooms: [],
      }, settings, today);
      hapticSuccess();
      await refresh();
      router.replace({ pathname: '/quote/[id]', params: { id: created.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save quote" icon="save" onPress={submit} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Customer name" icon="person" value={f.customerName} onChangeText={(customerName) => set({ customerName })} placeholder="Who is it for" maxLength={80} autoFocus={!existing} />
      <Field label="Phone" icon="call" value={f.phone} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" placeholder="Optional" maxLength={40} />
      <Field label="Job address" icon="location" value={f.address} onChangeText={(address) => set({ address })} placeholder="Optional" multiline maxLength={1000} />
      <Choice label="Measure in" options={UNIT_SYSTEMS} value={f.unit} onChange={(unit) => set({ unit })} labels={unitLabels} disabled={locked}
        help={locked ? 'Fixed once the quote has rooms.' : undefined} />
      <Field label="Currency" icon="money" value={f.currency} onChangeText={(currency) => set({ currency })} autoCapitalize="characters" maxLength={3} editable={!locked}
        help={locked ? 'Fixed once the quote has rooms.' : 'Three letters, such as USD'} />
      <Field label="Discount" icon="tag" value={f.discount} onChangeText={(discount) => set({ discount })} keyboardType="decimal-pad" maxLength={14}
        placeholder={localizeNumberText('Optional, e.g. 100.00', sep)} />
      <Field label="Tax rate (%)" icon="receipt" value={f.taxPercent} onChangeText={(taxPercent) => set({ taxPercent })} keyboardType="decimal-pad" maxLength={6}
        placeholder={localizeNumberText('Off, e.g. 8.25', sep)} />
    </Screen>
  );
}
