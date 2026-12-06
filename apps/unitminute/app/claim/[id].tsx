import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { deleteClaim, moveClaim } from '../../src/data/repository';
import { daysLeft, markPaid, upholdClaim, type Claim } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, Row, Screen, SectionLabel } from '../../src/ui/components';
import { appealLine, daysText } from '../../src/ui/claimText';
import { confirm } from '../../src/ui/confirm';
import { money } from '../../src/ui/format';
import { hapticSuccess } from '../../src/ui/haptics';
import { ClaimChip } from '../../src/ui/status';
import { microLabel, RADIUS, space, tabular, useUnitTheme } from '../../src/ui/theme';
import { useGuard } from '../../src/ui/useGuard';

const toSheet = (id: string, action: 'deny' | 'appeal' | 'writeOff') => router.push({ pathname: '/claim-action', params: { id, action } });

export default function ClaimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { home, today, refresh } = useApp();
  const { p } = useUnitTheme();
  const { busy, error, setError, run } = useGuard();
  const claim = home.claims.find((c) => c.id === id);
  if (!claim) return <Screen><Body>This claim is no longer in your records.</Body></Screen>;
  const currency = home.settings.currency;
  const left = daysLeft(claim.appealBy, today);

  const apply = (title: string, message: string, action: string, move: (c: Claim) => Claim) => void run(async () => {
    if (!(await confirm(title, message, action, false))) return;
    await moveClaim(claim.id, move);
    hapticSuccess();
    await refresh();
  });
  const remove = () => void run(async () => {
    if (!(await confirm('Delete this claim?', 'The claim record is removed from this device. This cannot be undone.', 'Delete'))) return;
    await deleteClaim(claim.id);
    await refresh();
    router.back();
  });
  const paid = () => apply('Mark as paid?', 'The claim moves to Paid and is no longer outstanding.', 'Mark paid', markPaid);
  const upheld = () => apply('Mark as upheld?', 'The denial stands after the appeal. You can still write it off.', 'Mark upheld', upholdClaim);

  return (
    <Screen>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <View accessible accessibilityLabel={`${claim.payer}, ${money(claim.amountMinor, currency)}`} style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Icon name="document" size={28} color={p.accent} />
        <View style={styles.heroText}>
          <Text style={[microLabel, { color: p.muted }]}>{claim.payer}</Text>
          <Text style={[styles.big, tabular, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit  minimumFontScale={0.6}>{money(claim.amountMinor, currency)}</Text>
        </View>
        <ClaimChip status={claim.status} />
      </View>
      {appealLine(claim, today) ? (
        <View accessible accessibilityLabel={appealLine(claim, today) ?? ''} style={[styles.appeal, { borderColor: left !== null && left <= 7 ? p.denied : p.rule, backgroundColor: p.panel }]}>
          <Icon name={left !== null && left < 0 ? 'overdue' : 'calendar'} size={22} color={left !== null && left <= 7 ? p.denied : p.accent} />
          <View style={styles.heroText}>
            <Text style={[styles.appealTitle, { color: p.ink }]}>{claim.appealBy ? `Appeal by ${claim.appealBy}` : 'No appeal-by date set'}</Text>
            <Text style={[styles.appealSub, { color: p.muted }]}>{left === null ? 'You set this date. Edit it from Appeal.' : `You set this  ·  ${daysText(left)}`}</Text>
          </View>
        </View>
      ) : null}
      <SectionLabel icon="list">Details</SectionLabel>
      <Row icon="person" title={claim.clientCode} subtitle="Client code" />
      <Row icon="calendar" title={claim.dateOfService} subtitle="Date of service" />
      <Row icon="share" title={claim.submittedOn} subtitle="Submitted" />
      {claim.denialReason ? <Row icon="note" title={claim.denialReason} subtitle="Denial reason" /> : null}
      {claim.writeOffReason ? <Row icon="void" title={claim.writeOffReason} subtitle="Write-off reason" /> : null}
      <SectionLabel icon="done">Next step</SectionLabel>
      {claim.status === 'submitted' ? (
        <>
          <Button icon="ok" label="Mark paid" accessibilityLabel="Mark this claim paid" onPress={paid} disabled={busy} />
          <Button kind="quiet" icon="close" label="Mark denied" accessibilityLabel="Record a denial with a reason" onPress={() => toSheet(claim.id, 'deny')} disabled={busy} />
        </>
      ) : null}
      {claim.status === 'denied' ? (
        <>
          <Button icon="history" label="Appeal" accessibilityLabel="Record that you appealed" onPress={() => toSheet(claim.id, 'appeal')} disabled={busy} />
          <Button kind="quiet" icon="void" label="Write off" accessibilityLabel="Write off this claim with a reason" onPress={() => toSheet(claim.id, 'writeOff')} disabled={busy} />
        </>
      ) : null}
      {claim.status === 'appealed' ? (
        <>
          <Button icon="ok" label="Mark paid" accessibilityLabel="Mark this claim paid" onPress={paid} disabled={busy} />
          <Button kind="quiet" icon="overdue" label="Mark upheld" accessibilityLabel="Mark the denial as upheld" onPress={upheld} disabled={busy} />
          <Button kind="quiet" icon="calendar" label="Change date" accessibilityLabel="Change the appeal-by date" onPress={() => toSheet(claim.id, 'appeal')} disabled={busy} />
        </>
      ) : null}
      {claim.status === 'upheld' ? <Button kind="quiet" icon="void" label="Write off" accessibilityLabel="Write off this claim with a reason" onPress={() => toSheet(claim.id, 'writeOff')} disabled={busy} /> : null}
      {claim.status === 'paid' || claim.status === 'writtenOff' ? <Body muted>This claim is closed.</Body> : null}
      <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this claim" onPress={remove} disabled={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  heroText: { flex: 1 },
  big: { fontSize: 32, lineHeight: 38, fontWeight: '600', textAlign: 'auto' },
  appeal: { borderWidth: 1.5, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m },
  appealTitle: { fontSize: 17, fontWeight: '700' },
  appealSub: { fontSize: 14, lineHeight: 19 },
});
