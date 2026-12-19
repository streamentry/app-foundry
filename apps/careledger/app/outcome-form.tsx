import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { advanceBill } from '../src/data/repository';
import { moveMessage, OUTCOME_LABELS, OUTCOMES, type Outcome } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Chip } from '../src/ui/fields';
import { View } from 'react-native';
import { useFormSave } from '../src/ui/useFormSave';

/** The result of the appeal as the plan told the family. A record, not a judgement by the app. */
export default function OutcomeForm() {
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const { records, today } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const { error, setError, busy, save } = useFormSave();
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  if (!bill || bill.state !== 'appealSent') return <Screen><Body>This bill has no appeal waiting for a decision.</Body></Screen>;

  const submit = () => void save(async () => {
    if (!outcome) throw new RangeError('Choose the outcome');
    await advanceBill(bill.id, 'decided', { outcome }, today);
    AccessibilityInfo.announceForAccessibility(moveMessage('decided', outcome));
  });

  return (
    <Screen footer={<Button icon="save" label="Save outcome" accessibilityLabel="Save the appeal outcome" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>What did the plan decide?</Body>
      <View accessibilityRole="radiogroup" accessibilityLabel="Outcome" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {OUTCOMES.map((o) => <Chip key={o} label={OUTCOME_LABELS[o]} on={o === outcome} onPress={() => setOutcome(o)} />)}
      </View>
    </Screen>
  );
}
