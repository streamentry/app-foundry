import { useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteExpense, saveExpense } from '../src/data/repository';
import { CATEGORIES, CATEGORY_LABELS, newId, parseExpenseForm, type Category } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { amountText } from '../src/ui/amountText';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Choice, DateField, Field } from '../src/ui/fields';
import { RecipientChoice } from '../src/ui/RecipientChoice';
import { useFormSave } from '../src/ui/useFormSave';

/** A care expense: date, category, amount in cents, who paid (a first name) and a note. */
export default function ExpenseForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, today, sep } = useApp();
  const existing = id ? records.expenses.find((e) => e.id === id) : undefined;
  const newExpenseId = useRef(newId('e')).current;
  const { error, setError, busy, save } = useFormSave();
  const [recipientId, setRecipientId] = useState<string | null>(existing?.recipientId ?? (records.recipients.length === 1 ? records.recipients[0]?.id ?? null : null));
  const [date, setDate] = useState<string | null>(existing?.date ?? today);
  const [category, setCategory] = useState<Category>(existing?.category ?? 'pharmacy');
  const [amount, setAmount] = useState(amountText(existing?.amountMinor, sep));
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? '');
  const [note, setNote] = useState(existing?.note ?? '');

  const submit = () => void save(async () => {
    const f = parseExpenseForm({ recipientId, date, category, amount, paidBy, note }, sep);
    await saveExpense({ id: existing?.id ?? newExpenseId, ...f });
  });

  const removing = useRef(false);
  const remove = async () => {
    if (!existing || removing.current) return;
    removing.current = true;
    try {
      if (!(await confirm('Delete this expense?', 'It is removed from the month total. This cannot be undone.', 'Delete'))) return;
      await save(() => deleteExpense(existing.id));
    } finally {
      removing.current = false;
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save expense" accessibilityLabel="Save the expense" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Amount" icon="money" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} autoFocus={!existing} />
      <Choice label="Category" options={CATEGORIES} labels={CATEGORY_LABELS} value={category} onChange={setCategory} />
      <DateField label="Date" value={date} onChange={setDate} />
      <Field label="Paid by" icon="person" value={paidBy} onChangeText={setPaidBy} maxLength={40} autoCapitalize="words" help="A first name. Totals are shown per person; nothing is split." />
      <RecipientChoice people={records.recipients} value={recipientId} onChange={setRecipientId} />
      <Field label="Note" icon="note" value={note} onChangeText={setNote} multiline maxLength={200} />
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this expense" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
