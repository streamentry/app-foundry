import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { advanceBill } from '../src/data/repository';
import { canTransition, moveMessage } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Voiding needs a reason. The bill stays on record, read-only. */
export default function VoidForm() {
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const { records, today } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const { error, setError, busy, save } = useFormSave();
  const [reason, setReason] = useState('');

  if (!bill || !canTransition(bill.state, 'void')) return <Screen><Body>This bill can no longer be voided.</Body></Screen>;

  const submit = async () => {
    if (!reason.trim()) { setError('Enter a reason'); return; }
    if (!(await confirm(`Void ${bill.provider}?`, 'The bill stays on record as void and cannot be edited. This cannot be undone.', 'Void'))) return;
    await save(async () => {
      await advanceBill(bill.id, 'void', { reason }, today);
      AccessibilityInfo.announceForAccessibility(moveMessage('void'));
    });
  };

  return (
    <Screen footer={<Button kind="danger" icon="void" label="Void bill" accessibilityLabel={`Void the bill from ${bill.provider}`} onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>The bill stays visible as void. Say why.</Body>
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus />
    </Screen>
  );
}
