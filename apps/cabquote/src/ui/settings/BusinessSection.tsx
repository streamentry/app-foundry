import { useState } from 'react';
import { saveSettings } from '../../data/repository';
import {
  formatInvoiceLabel, formatQuoteLabel, parseSettingsForm, skippedQuoteNumbers, type Counters, type Settings, type Tombstone,
} from '../../domain/index.ts';
import { Body, Button, SectionLabel } from '../components';
import { Field } from '../fields';
import { hapticSuccess } from '../haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

/** Business details printed on quotes and invoices. Currency is locked once quotes exist so totals never mix currencies. */
export function BusinessSection({ settings, locked, run, busy, refresh }: {
  settings: Settings; locked: boolean; run: Run; busy: boolean; refresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    businessName: settings.businessName, phone: settings.phone, address: settings.address, invoicePrefix: settings.invoicePrefix,
    terms: settings.terms, currency: settings.currency,
  });
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const save = () => void run(async () => {
    await saveSettings(parseSettingsForm(form, settings.setupDone));
    hapticSuccess();
    await refresh();
    return 'Saved. New invoices use this prefix; issued invoices keep their numbers.';
  });
  return (
    <>
      <SectionLabel icon="business">Your business</SectionLabel>
      <Field label="Business name" icon="business" value={form.businessName} onChangeText={set('businessName')} maxLength={80} autoCapitalize="words" />
      <Field label="Phone" icon="call" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={40} />
      <Field label="Address" icon="location" value={form.address} onChangeText={set('address')} multiline maxLength={200} />
      <Field label="Invoice prefix" icon="number" value={form.invoicePrefix} onChangeText={set('invoicePrefix')} maxLength={6} autoCapitalize="characters" autoCorrect={false} />
      <Field label="Terms line" icon="note" value={form.terms} onChangeText={set('terms')} multiline maxLength={1000} placeholder="Shown at the bottom of each document" />
      <Field
        label="Currency code"
        icon="coins"
        value={form.currency}
        onChangeText={set('currency')}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!locked}
        help={locked ? 'Locked once you have quotes, so totals never mix currencies.' : 'Three letters, like USD.'}
      />
      <Button icon="save" label="Save" accessibilityLabel="Save business details" onPress={save} disabled={busy} />
    </>
  );
}

/** Next numbers, and the numbers skipped by deleted drafts. Numbers are never reused. */
export function NumbersSection({ counters, prefix, tombstones }: { counters: Counters; prefix: string; tombstones: readonly Tombstone[] }) {
  const skipped = skippedQuoteNumbers(tombstones);
  return (
    <>
      <SectionLabel icon="number">Numbers</SectionLabel>
      <Body>{`Next quote ${formatQuoteLabel(counters.nextQuote)}. Next invoice ${formatInvoiceLabel(prefix, counters.nextInvoice)}.`}</Body>
      <Body muted>{skipped.length > 0 ? `Skipped by deleted drafts: ${skipped.map(formatQuoteLabel).join(', ')}.` : 'No skipped numbers.'}</Body>
    </>
  );
}
