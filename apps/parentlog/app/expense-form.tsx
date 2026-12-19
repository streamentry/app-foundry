import { useState } from 'react';
import { createEntry, editEntry } from '../src/data/repository';
import {
  EXPENSE_CATEGORIES, EXPENSE_LABELS, dateKey, fieldsChanged, formatMinorForEdit, formatPercent, isExpenseLocked, localDateKey, occurredFromDate,
  parseExpenseForm, toEditText, type DateKey, type ExpenseCategory, type Party,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { SharePreview } from '../src/ui/ExpenseFields';
import { Choice, DateField, Field, MultiPick } from '../src/ui/fields';
import { useDiscardGuard } from '../src/ui/useDiscardGuard';
import { useEditing } from '../src/ui/useEditing';
import { useFormSave } from '../src/ui/useFormSave';

const PARTIES = ['me', 'other'] as const;

/** The values the form opened with. Any difference later means unsaved changes. */
type ExpenseFields = {
  day: DateKey; category: ExpenseCategory; description: string; amount: string; paidBy: Party; share: string; kids: string[];
};

export default function ExpenseForm() {
  const { records, sep } = useApp();
  const { settings } = records;
  const { existing, missing } = useEditing('expense');
  const { error, setError, busy, save } = useFormSave();
  const [initial] = useState((): ExpenseFields => {
    const bps = existing ? existing.otherShareBps : settings.otherShareBps;
    return {
      day: existing ? localDateKey(existing.occurredAt, existing.utcOffsetMin) : dateKey(new Date()),
      category: existing?.category ?? 'school',
      description: existing?.description ?? '',
      amount: existing ? formatMinorForEdit(existing.amountMinor, sep) : '',
      paidBy: existing?.paidBy ?? 'me',
      share: bps === null ? '' : toEditText(formatPercent(bps), sep),
      kids: existing ? [...existing.children] : [],
    };
  });
  const [day, setDay] = useState(initial.day);
  const [category, setCategory] = useState<ExpenseCategory>(initial.category);
  const [description, setDescription] = useState(initial.description);
  const [amount, setAmount] = useState(initial.amount);
  const [paidBy, setPaidBy] = useState<Party>(initial.paidBy);
  const [share, setShare] = useState(initial.share);
  const [kids, setKids] = useState<string[]>([...initial.kids]);
  const allowLeave = useDiscardGuard(!missing && fieldsChanged(initial, { day, category, description, amount, paidBy, share, kids }));
  if (missing) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const locked = existing ? isExpenseLocked(existing) : false;
  const sameDay = existing && day === localDateKey(existing.occurredAt, existing.utcOffsetMin);
  const submit = () => void save(() => {
    const occurredAt = sameDay && existing ? new Date(existing.occurredAt) : occurredFromDate(day, new Date());
    const input = parseExpenseForm({ occurredAt, category, description, amountText: amount, paidBy, shareText: share, children: kids, sep });
    return existing ? editEntry(existing.id, input) : createEntry(input);
  }, !existing, allowLeave);

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the expense" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <SharePreview amountText={amount} shareText={share} sep={sep} currency={settings.currency} />
      <DateField label="Date" value={day} onChange={(v) => v && setDay(v)} maximumDate={new Date()} />
      <Choice label="Category" options={EXPENSE_CATEGORIES} value={category} labels={EXPENSE_LABELS} onChange={setCategory} />
      {locked ? <Banner text="Settled or waived. Amount, payer and share are fixed." /> : null}
      <Field
        label={`Amount (${settings.currency})`} icon="money" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={14}
        placeholder="0.00" editable={!locked}
      />
      <Choice
        label="Paid by" options={PARTIES} value={paidBy} labels={{ me: 'Me', other: settings.otherParentLabel }}
        onChange={(v) => !locked && setPaidBy(v)}
      />
      <Field
        label="Other parent share (%)" icon="coins" value={share} onChangeText={setShare} keyboardType="decimal-pad" maxLength={6}
        placeholder="Set by you" editable={!locked} help="Their part of this amount. Your part is the rest."
      />
      <Field label="Description" icon="note" value={description} onChangeText={setDescription} maxLength={100} placeholder="Optional" />
      <MultiPick label="Children" options={settings.children} value={kids} onChange={setKids} />
    </Screen>
  );
}
