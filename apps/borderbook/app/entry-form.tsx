import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteEntry, saveEntry } from '../src/data/repository';
import { amountForEdit, makeEntry, newId, parseAmount } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, EmptyState, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { DateField, Field } from '../src/ui/fields';
import { dateText, money } from '../src/ui/format';
import { useFormSave } from '../src/ui/useFormSave';

export default function EntryForm() {
  const { accountId, id } = useLocalSearchParams<{ accountId?: string; id?: string }>();
  const { records, today, sep } = useApp();
  const account = records.accounts.find((a) => a.id === accountId);
  const existing = id ? records.entries.find((e) => e.id === id) : undefined;
  const [date, setDate] = useState(existing?.date ?? today);
  const [amount, setAmount] = useState(existing && account ? amountForEdit(existing.balanceMinor, account.currency, sep) : '');
  const { error, setError, busy, save } = useFormSave();
  const entryId = useMemo(() => existing?.id ?? newId('e'), [existing?.id]);
  if (!account) return <Screen><EmptyState icon="warning" title="Account not found" /></Screen>;

  const submit = () => {
    try {
      const minor = parseAmount(amount, account.currency, sep);
      if (minor === null) throw new RangeError('Enter the balance');
      const entry = makeEntry({ id: entryId, accountId: account.id, date, balanceMinor: minor });
      void save(async () => { await saveEntry(entry); }, 'This balance could not be saved.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This balance cannot be saved.');
    }
  };

  const remove = async () => {
    if (!existing) return;
    await save(() => deleteEntry(existing.id), 'This balance could not be deleted.', () => confirm('Delete this balance?', `${money(existing.balanceMinor, account.currency)} on ${dateText(existing.date)} will be removed.`, 'Delete'));
  };

  const same = records.entries.find((e) => e.accountId === account.id && e.date === date && e.id !== entryId);
  return (
    <Screen footer={<Button icon="save" label="Save balance" accessibilityLabel="Save this balance" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <DateField label="Date" value={date} onChange={(v) => { if (v) setDate(v); }} />
      <Field
        label={`Balance in ${account.currency}`}
        icon="money"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        maxLength={20}
        help={same ? `This replaces the ${money(same.balanceMinor, account.currency)} entered for this date.` : 'The balance on that date, as you read it.'}
      />
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this balance" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
