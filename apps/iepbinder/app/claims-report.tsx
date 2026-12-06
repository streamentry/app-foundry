import { useMemo, useState } from 'react';
import { claimsInRange, claimTotals } from '../src/domain/index.ts';
import { shareClaimsPdf } from '../src/services/report';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Figure, Screen } from '../src/ui/components';
import { DateField } from '../src/ui/fields';
import { money, plural } from '../src/ui/format';
import { useRunner } from '../src/ui/useRunner';

/** A claims table for a service-date range, with totals, as a PDF to share. */
export default function ClaimsReport() {
  const { records, activeChild, today } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const [from, setFrom] = useState<string | null>(`${today.slice(0, 4)}-01-01`);
  const [to, setTo] = useState<string | null>(today);
  const currency = records.settings.currency;
  const picked = useMemo(() => {
    if (!activeChild || !from || !to) return null;
    try {
      return claimsInRange(records.claims, activeChild.id, from, to);
    } catch {
      return null;
    }
  }, [records.claims, activeChild, from, to]);

  if (!activeChild) return <Screen><Body>No child in the binder.</Body></Screen>;
  const totals = picked ? claimTotals(picked) : null;

  const share = () => void run(async () => {
    if (!picked || !from || !to) throw new RangeError('Choose a start date that is not after the end date');
    await shareClaimsPdf(picked, activeChild, currency, from, to);
    return null;
  });

  return (
    <Screen footer={<Button icon="share" label="Share PDF" accessibilityLabel="Make the claims PDF and open the share sheet" onPress={share} disabled={busy || !picked || picked.length === 0} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DateField label="From service date" value={from} onChange={setFrom} />
      <DateField label="To service date" value={to} onChange={setTo} />
      {totals ? (
        <>
          <Body muted>{`${plural(totals.count, 'claim', 'claims')} for ${activeChild.name}`}</Body>
          <Figure label="Charged" value={money(totals.chargedMinor, currency)} size={22} />
          <Figure label="Reimbursed" value={money(totals.reimbursedMinor, currency)} size={22} />
          <Figure label="Outstanding on open claims" value={money(totals.outstandingMinor, currency)} size={22} />
        </>
      ) : <Banner tone="error" text="Choose a start date that is not after the end date." />}
    </Screen>
  );
}
