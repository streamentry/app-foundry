import { useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { changeClaim } from '../src/data/repository';
import { claimOutcomeMessage } from '../src/domain/announce.ts';
import { CLAIM_LABELS, outcomeFor, outstandingMinor, parseMoney, parseOutcomeForm, recordOutcome, type ClaimStatus } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { DateField, Field } from '../src/ui/fields';
import { money } from '../src/ui/format';
import { confirm } from '../src/ui/confirm';
import { useFormSave } from '../src/ui/useFormSave';

/** Records what the insurer paid. Enter the total reimbursed so far; the status follows from it. */
export default function ClaimOutcome() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, today, sep } = useApp();
  const claim = records.claims.find((c) => c.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [total, setTotal] = useState('');
  const [on, setOn] = useState<string | null>(today);
  const preview = useMemo(() => {
    if (!claim) return null;
    try {
      const minor = parseMoney(total, sep);
      return minor === null ? null : CLAIM_LABELS[outcomeFor(claim, minor)];
    } catch {
      return null;
    }
  }, [claim, total, sep]);

  if (!claim || (claim.status !== 'submitted' && claim.status !== 'resubmitted')) {
    return <Screen><Body>This claim is not waiting for an outcome.</Body></Screen>;
  }
  const currency = records.settings.currency;

  const submit = async () => {
    if (busy) return;
    let minor: number;
    try {
      if (!on) throw new RangeError('Choose the date');
      minor = parseOutcomeForm(total, sep);
      if (outcomeFor(claim, minor) === 'denied'
        && !(await confirm('Mark as denied?', `You entered ${money(minor, currency)} paid. The claim will be marked ${CLAIM_LABELS.denied}.`, 'Mark denied', false))) return;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Check the amount.');
      return;
    }
    const paid = minor;
    const date = on;
    const result: { status: ClaimStatus | null; outstanding: number } = { status: null, outstanding: 0 };
    const ok = await save(async () => {
      await changeClaim(claim.id, (stored) => {
        const updated = recordOutcome(stored, paid, date, today);
        result.status = updated.status;
        result.outstanding = outstandingMinor(updated);
        return updated;
      });
    });
    if (ok && result.status) {
      AccessibilityInfo.announceForAccessibility(claimOutcomeMessage(result.status, money(result.outstanding, currency)));
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the outcome" onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`Charged ${money(claim.chargedMinor, currency)}.`}</Body>
      <Field label={`Total reimbursed (${currency})`} icon="coins" value={total} onChangeText={setTotal} keyboardType="decimal-pad" maxLength={14} autoFocus help={`Already recorded ${money(claim.reimbursedMinor, currency)}. Type the total paid so far, or 0.`} />
      <DateField label="Outcome date" value={on} onChange={setOn} maximumDate={new Date()} />
      {preview ? <Banner text={`Will be marked: ${preview}`} /> : null}
    </Screen>
  );
}
