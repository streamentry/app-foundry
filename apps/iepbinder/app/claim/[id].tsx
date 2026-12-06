import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { deleteClaim } from '../../src/data/repository';
import { CLAIM_LABELS, outstandingMinor, overReimbursedMinor } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, Figure, Row, Screen, SectionLabel } from '../../src/ui/components';
import { confirm } from '../../src/ui/confirm';
import { DetailHeader } from '../../src/ui/DetailHeader';
import { money, plural, showDate } from '../../src/ui/format';
import { StatusChip } from '../../src/ui/status';
import { claimTone, space, useBinderTheme } from '../../src/ui/theme';
import { useRunner } from '../../src/ui/useRunner';

export default function ClaimDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { p } = useBinderTheme();
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const claim = records.claims.find((c) => c.id === id);
  const child = records.children.find((c) => c.id === claim?.childId);
  if (!claim || !child) return <Screen><Body>This claim is no longer in your binder.</Body></Screen>;

  const currency = records.settings.currency;
  const over = overReimbursedMinor(claim);
  const open = claim.status !== 'closed';
  const go = (pathname: '/claim-date' | '/claim-outcome' | '/reason-form' | '/claim-form', params: Record<string, string>) => router.push({ pathname, params });

  const remove = () => void run(async () => {
    if (!(await confirm('Delete this claim?', 'It is removed from the binder and from the totals. This cannot be undone.', 'Delete claim'))) return null;
    await deleteClaim(claim.id);
    await refresh();
    router.back();
    return null;
  });

  const footer = claim.status === 'unsubmitted'
    ? <Button icon="share" label="Mark submitted" accessibilityLabel="Record that you submitted this claim" onPress={() => go('/claim-date', { id: claim.id, kind: 'submit' })} />
    : claim.status === 'submitted' || claim.status === 'resubmitted'
      ? <Button icon="coins" label="Record outcome" accessibilityLabel="Record what the insurer paid" onPress={() => go('/claim-outcome', { id: claim.id })} />
      : claim.status === 'denied' || claim.status === 'partly'
        ? <Button icon="restore" label="Resubmit" accessibilityLabel="Record that you submitted this claim again" onPress={() => go('/claim-date', { id: claim.id, kind: 'resubmit' })} />
        : undefined;

  return (
    <Screen footer={footer}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DetailHeader icon="receipt" tint={p.tabClaims} title={claim.provider} subtitle={`${claim.service} · ${showDate(claim.serviceOn)} · ${child.name}`}>
        <StatusChip tone={claimTone(p, claim.status, CLAIM_LABELS[claim.status])} />
      </DetailHeader>
      <View style={styles.figures}>
        <Figure label="Charged" value={money(claim.chargedMinor, currency)} size={20} />
        <Figure label="Reimbursed" value={money(claim.reimbursedMinor, currency)} size={20} />
        <Figure label="Outstanding" value={money(outstandingMinor(claim), currency)} size={20} color={outstandingMinor(claim) > 0 && open ? p.dueSoon : p.ink} />
      </View>
      {over > 0 ? <Banner text={`The insurer paid ${money(over, currency)} more than you charged.`} /> : null}
      <SectionLabel icon="calendar">Dates</SectionLabel>
      <Row icon="calendar" title="Service" subtitle={showDate(claim.serviceOn)} />
      {claim.paidOn ? <Row icon="money" title="Paid to provider" subtitle={showDate(claim.paidOn)} /> : null}
      {claim.submittedOn ? <Row icon="share" title={claim.attempts > 1 ? `Last submitted (${plural(claim.attempts, 'time', 'times')})` : 'Submitted'} subtitle={showDate(claim.submittedOn)} /> : null}
      {claim.outcomeOn ? <Row icon="coins" title="Last outcome" subtitle={showDate(claim.outcomeOn)} /> : null}
      {claim.followUpOn ? <Row icon="bell" title="Follow up" subtitle={showDate(claim.followUpOn)} /> : null}
      {claim.closedOn ? <Row icon="void" title="Closed" subtitle={`${showDate(claim.closedOn)}: ${claim.closeReason}`} /> : null}
      <View>
        {open ? <Button kind="quiet" icon="edit" label="Edit" accessibilityLabel="Edit the claim details" disabled={busy} onPress={() => go('/claim-form', { id: claim.id })} /> : null}
        {open ? <Button kind="quiet" icon="void" label="Close claim" accessibilityLabel="Close this claim with a reason" disabled={busy} onPress={() => go('/reason-form', { kind: 'close-claim', id: claim.id })} /> : null}
        <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this claim" disabled={busy} onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl, marginVertical: space.m },
});
