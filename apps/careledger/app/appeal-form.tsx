import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveAppealBy } from '../src/data/repository';
import { canEditAppealDate, deadlineInfo } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { DateField } from '../src/ui/fields';
import { DeadlineChip } from '../src/ui/status';
import { useFormSave } from '../src/ui/useFormSave';

/** The appeal-by date. You set this: CareLedger ships no deadlines and does not know the plan's rules. */
export default function AppealForm() {
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const { records, today } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const { error, setError, busy, save } = useFormSave();
  const [date, setDate] = useState<string | null>(bill?.appealBy ?? null);

  if (!bill || !canEditAppealDate(bill.state)) return <Screen><Body>The appeal-by date can no longer be changed.</Body></Screen>;

  return (
    <Screen footer={<Button icon="save" label="Save date" accessibilityLabel="Save the appeal-by date" onPress={() => void save(() => saveAppealBy(bill.id, date, today))} disabled={busy} />}>
      <Body muted>Enter the date from the plan&apos;s letter. You set this; CareLedger does not know any deadline.</Body>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <DateField label="Appeal by" value={date} onChange={setDate} clearable />
      {date ? <DeadlineChip info={deadlineInfo(date, today)} what="Appeal by" /> : null}
    </Screen>
  );
}
