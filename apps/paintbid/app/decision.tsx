import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveQuote } from '../src/data/repository';
import {
  acceptQuote, declineQuote, METHOD_LABELS, METHODS, quoteLabel, quoteTotals, voidQuote, type AcceptMethod, type Quote,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { ask } from '../src/ui/dialogs';
import { money } from '../src/ui/format';
import { hapticSuccess } from '../src/ui/haptics';
import { Choice, DateField, Field } from '../src/ui/inputs';

type Mode = 'accept' | 'decline' | 'void';

const COPY: Record<Mode, { button: string; confirm: string; destructive: boolean }> = {
  accept: { button: 'Record accepted', confirm: 'Record accepted', destructive: false },
  decline: { button: 'Record declined', confirm: 'Record declined', destructive: false },
  void: { button: 'Void quote', confirm: 'Void', destructive: true },
};

interface Form { readonly name: string; readonly date: string; readonly method: AcceptMethod; readonly note: string }

function build(mode: Mode, q: Quote, f: Form): Quote {
  if (mode === 'accept') return acceptQuote(q, { name: f.name, acceptedOn: f.date, method: f.method, note: f.note });
  if (mode === 'decline') return declineQuote(q, f.date, f.note);
  return voidQuote(q, f.date, f.note);
}

function confirmMessage(mode: Mode, q: Quote): string {
  const label = quoteLabel(q);
  const total = money(quoteTotals(q).totalMinor, q.currency);
  if (mode === 'accept') return `${label}, ${total}, becomes ACCEPTED and read-only. To change it later, duplicate it.`;
  if (mode === 'decline') return `${label} becomes DECLINED. It stays on the list and can still be voided.`;
  return `${label} becomes VOID. The number stays on record and is never reused. This cannot be undone.`;
}

export default function Decision() {
  const { id, mode: modeParam } = useLocalSearchParams<{ id: string; mode: Mode }>();
  const mode: Mode = modeParam === 'decline' || modeParam === 'void' ? modeParam : 'accept';
  const { quotes, today, refresh } = useRecords();
  const quote = quotes.find((q) => q.id === id);
  const [form, setForm] = useState<Form>({ name: '', date: today, method: 'inPerson', note: '' });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!quote) return <Screen><Body>This quote no longer exists.</Body></Screen>;
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async () => {
    setError(null);
    try {
      const next = build(mode, quote, form);
      if (!(await ask(`${COPY[mode].confirm} for ${quoteLabel(quote)}?`, confirmMessage(mode, quote), COPY[mode].confirm, COPY[mode].destructive))) return;
      setSaving(true);
      await saveQuote(next);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button kind={COPY[mode].destructive ? 'danger' : 'primary'} icon={mode === 'void' ? 'void' : 'save'} label={COPY[mode].button} onPress={submit} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${quoteLabel(quote)}, ${quote.customerName}`}</Body>
      {mode === 'accept' ? (
        <>
          <Banner text="Acceptance record — not an electronic signature." />
          <Field label="Accepted by" icon="person" value={form.name} onChangeText={(name) => set({ name })} placeholder="Who said yes" maxLength={80} autoFocus />
          <DateField label="Accepted on" value={form.date} onChange={(date) => set({ date })} />
          <Choice label="Method" options={METHODS} value={form.method} onChange={(method) => set({ method })} labels={METHOD_LABELS} />
          <Field label="Note" icon="note" value={form.note} onChangeText={(note) => set({ note })} placeholder="Optional" multiline maxLength={500} />
        </>
      ) : (
        <>
          <DateField label={mode === 'decline' ? 'Declined on' : 'Voided on'} value={form.date} onChange={(date) => set({ date })} />
          <Field label={mode === 'void' ? 'Reason (required)' : 'Note'} icon="note" value={form.note} onChangeText={(note) => set({ note })}
            placeholder={mode === 'void' ? 'Why this quote no longer stands' : 'Optional'} multiline maxLength={500} autoFocus={mode === 'void'} />
        </>
      )}
    </Screen>
  );
}
