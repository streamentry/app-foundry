import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { deleteCertification, saveCertification } from '../src/data/repository';
import {
  addDays, addMonths, creditsText, dateKey, formatMoney, makeCertification, makeCycle, newId, openCycle, parseCredits, parseMoney,
} from '../src/domain/certs';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function CertForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { certs, cycles, entries, refresh } = useRecords();
  const pro = usePro();
  const existing = id ? certs.find((c) => c.id === id) : undefined;
  const current = existing ? openCycle(existing.id, cycles) : null;
  const today = dateKey(new Date());

  const [issuer, setIssuer] = useState(existing?.issuer ?? '');
  const [name, setName] = useState(existing?.name ?? '');
  const [credentialId, setCredentialId] = useState(existing?.credentialId ?? '');
  const [earnedOn, setEarnedOn] = useState<string | null>(existing?.earnedOn ?? null);
  const [start, setStart] = useState<string | null>(current?.start ?? today);
  const [end, setEnd] = useState<string | null>(current?.end ?? addDays(addMonths(today, 36), -1));
  const [required, setRequired] = useState(current?.requiredQuarters ? creditsText(current.requiredQuarters) : '');
  const [annualMin, setAnnualMin] = useState(existing?.annualMinQuarters ? creditsText(existing.annualMinQuarters) : '');
  const [feeDue, setFeeDue] = useState<string | null>(existing?.feeDue ?? null);
  const [fee, setFee] = useState(existing ? formatMoney(existing.feeMinor) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    if (!start || !end) { setError('Choose the cycle start and end dates.'); return; }
    if (!existing && !canAddAsset(PRO_PLAN, certs.length, pro.isPro).allowed) {
      router.replace({ pathname: '/pro', params: { reason: 'certs' } });
      return;
    }
    try {
      setSaving(true);
      const certId = existing?.id ?? newId('cert');
      const cert = makeCertification({
        id: certId, issuer, name, credentialId, earnedOn, annualMinQuarters: parseCredits(annualMin),
        feeDue, feeMinor: parseMoney(fee), notes,
      });
      const cycle = makeCycle({
        id: current?.id ?? newId('cyc'), certId, start, end, requiredQuarters: parseCredits(required), closedOn: null,
      });
      await saveCertification(cert, cycle);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This certification could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const count = entries.filter((e) => e.certId === existing.id).length;
    const cycleCount = cycles.filter((c) => c.certId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      `This also deletes ${cycleCount} cycle${cycleCount === 1 ? '' : 's'} and ${count} credit entr${count === 1 ? 'y' : 'ies'}. This cannot be undone. Export or back up first if you may need them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteCertification(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This certification could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Add certification'} accessibilityLabel={existing ? 'Save changes' : 'Add certification'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Issuer" value={issuer} onChangeText={setIssuer} placeholder="Who issued it" maxLength={80} autoFocus={!existing} />
      <Field label="Certification name" value={name} onChangeText={setName} placeholder="As it appears on your certificate" maxLength={80} />
      <Field label="Credential ID" value={credentialId} onChangeText={setCredentialId} placeholder="Optional" maxLength={80} autoCapitalize="characters" autoCorrect={false} />
      <DateField label="Earned on (optional)" value={earnedOn} onChange={setEarnedOn} optional />

      <SectionLabel icon="calendar">{existing ? 'Current cycle' : 'Renewal cycle'}</SectionLabel>
      <DateField label="Cycle starts" value={start} onChange={setStart} />
      <DateField label="Cycle ends (expiry / renewal deadline)" value={end} onChange={setEnd} help="Last day, as your issuer states it." />
      <Field
        label="Credits required this cycle"
        value={required}
        onChangeText={setRequired}
        keyboardType="decimal-pad"
        placeholder="Optional, e.g. 120"
        help="Your issuer's requirement, in steps of 0.25. Never looked up."
        maxLength={7}
      />
      <Field label="Annual minimum (optional)" value={annualMin} onChangeText={setAnnualMin} keyboardType="decimal-pad"
        placeholder="e.g. 20" help="Checked per cycle year, counted from the cycle start." maxLength={7} />

      <SectionLabel icon="money">Fee</SectionLabel>
      <DateField label="Annual fee due (optional)" value={feeDue} onChange={setFeeDue} optional />
      <Field label="Fee amount (optional)" value={fee} onChangeText={setFee} keyboardType="decimal-pad" placeholder="e.g. 125.00"
        help="In your own currency, for your reference only." maxLength={14} />

      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Renewal steps, portal reminders, who to contact…" multiline maxLength={500} />
      {existing ? (
        <>
          <Body muted>For a new cycle, use Next cycle on the certification screen instead of changing dates.</Body>
          <Button kind="danger" icon="delete" label="Delete certification" accessibilityLabel="Delete certification and all its cycles" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
