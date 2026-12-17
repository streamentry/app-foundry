import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { saveStatement } from '../src/data/repository';
import { canEditStatement, parseStatementForm, statementSavedMessage } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { amountText } from '../src/ui/amountText';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** The plan's explanation of benefits, typed in by the family. Nothing is read from a scan or a plan. */
export default function StatementForm() {
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const { records, today, sep } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const { error, setError, busy, save } = useFormSave();
  const s = bill?.statement;
  const [billed, setBilled] = useState(amountText(s?.billedMinor ?? bill?.billedMinor, sep));
  const [allowed, setAllowed] = useState(amountText(s?.allowedMinor, sep));
  const [planPaid, setPlanPaid] = useState(amountText(s?.planPaidMinor, sep));
  const [share, setShare] = useState(amountText(s?.shareMinor, sep));

  if (!bill || !canEditStatement(bill.state)) return <Screen><Body>The statement for this bill can no longer be changed. Add a note on the bill instead.</Body></Screen>;

  const submit = () => void save(async () => {
    const statement = parseStatementForm({ billed, allowed, planPaid, share }, sep);
    await saveStatement(bill.id, statement, today);
    AccessibilityInfo.announceForAccessibility(statementSavedMessage(bill.askedMinor, statement, records.settings.currency));
  });

  return (
    <Screen footer={<Button icon="save" label="Save statement" accessibilityLabel="Save the statement numbers" onPress={submit} disabled={busy} />}>
      <Body muted>Type the numbers from the plan&apos;s statement (the explanation of benefits).</Body>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Billed" icon="money" value={billed} onChangeText={setBilled} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} autoFocus />
      <Field label="Plan allowed" icon="document" value={allowed} onChangeText={setAllowed} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
      <Field label="Plan paid" icon="coins" value={planPaid} onChangeText={setPlanPaid} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
      <Field label="Your share" icon="person" value={share} onChangeText={setShare} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} help="What the statement says you may owe." />
    </Screen>
  );
}
