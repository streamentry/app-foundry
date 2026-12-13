import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { creditsText, describeDaysLeft, describeFee, describeGauge, describePace, formatCredits, type CertSummary } from '../domain/certs';
import { spokenDate } from '../domain/display';
import { CycleGauge, StatusTag } from './components';
import { fonts, MIN_TARGET, space, STATUS_WORD, statusColor, tabular, useOakTheme } from './theme';

/** Home-screen instrument: dial on the leading edge, figures on the trailing edge; one accessible button. */
export function CertPanel({ summary, onPress }: { summary: CertSummary; onPress: () => void }) {
  const { p } = useOakTheme();
  const { cert, progress } = summary;
  const fee = describeFee(summary.feeDaysLeft);
  if (!progress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${cert.name}. No current cycle.`} onPress={onPress}
        style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Text style={[styles.name, { color: p.ink }]}>{cert.name}</Text>
      </Pressable>
    );
  }
  const c = statusColor(p, progress.status);
  const req = progress.cycle.requiredQuarters;
  const logged = req === null ? formatCredits(progress.loggedQuarters) : `${formatCredits(progress.loggedQuarters)} / ${formatCredits(req)}`;
  const pace = describePace(progress);
  const days = describeDaysLeft(progress.daysLeft);
  const label = [
    `${cert.name}, ${cert.issuer}`, STATUS_WORD[progress.status].toLowerCase(),
    req === null ? `${creditsText(progress.loggedQuarters)} credits logged` : `${creditsText(progress.loggedQuarters)} of ${creditsText(req)} credits logged`,
    `${days}, cycle ends ${spokenDate(progress.cycle.end)}`, pace, fee ?? '',
  ].filter(Boolean).join('. ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens the cycle dashboard and evidence ledger"
      onPress={onPress}
      style={({ pressed }) => [styles.panel, { backgroundColor: p.panel, borderColor: pressed ? p.signal : p.rule }]}
    >
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <CycleGauge
          size={112}
          creditFraction={progress.creditFraction}
          timeFraction={progress.timeFraction}
          status={progress.status}
          center={progress.creditFraction === null ? creditsText(progress.loggedQuarters) : `${Math.round(progress.creditFraction * 100)}%`}
          centerLabel={progress.creditFraction === null ? 'CREDITS' : 'LOGGED'}
          description={describeGauge(progress)}
        />
        <View style={styles.figures}>
          <View style={styles.issuerRow}>
            <Icon name="certificate" size={15} color={p.signal} weight="semibold" />
            <Text style={[styles.issuer, { color: p.muted }]} numberOfLines={1}>{cert.issuer.toUpperCase()}</Text>
          </View>
          <Text style={[styles.name, { color: p.ink }]}>{cert.name}</Text>
          <StatusTag status={progress.status} />
          <View style={[styles.line, { borderTopColor: p.rule }]}>
            <Text style={[styles.k, { color: p.muted }]}>CREDITS</Text>
            <Text style={[styles.v, tabular, { color: p.ink }]}>{logged}</Text>
          </View>
          <View style={[styles.line, { borderTopColor: p.rule }]}>
            <Text style={[styles.k, { color: p.muted }]}>ENDS</Text>
            <Text style={[styles.v, tabular, { color: progress.daysLeft < 0 ? p.ended : p.ink }]}>{progress.cycle.end} · {days}</Text>
          </View>
          {pace ? <Text style={[styles.pace, tabular, { color: c }]}>{pace}</Text> : null}
          {fee ? (
            <View style={styles.issuerRow}>
              <Icon name="money" size={14} color={(summary.feeDaysLeft ?? 1) < 0 ? p.ended : p.muted} />
              <Text style={[styles.fee, tabular, { color: (summary.feeDaysLeft ?? 1) < 0 ? p.ended : p.muted }]}>{fee}</Text>
            </View>
          ) : null}
          <Icon name="chevronRight" size={16} color={p.muted} weight="semibold" style={styles.chevron} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 4, padding: space.l, marginBottom: space.m, minHeight: MIN_TARGET },
  row: { flexDirection: 'row', gap: space.l, alignItems: 'flex-start' },
  figures: { flex: 1, gap: space.xs },
  issuerRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  chevron: { alignSelf: 'flex-end' },
  issuer: { flexShrink: 1, fontFamily: fonts.display, fontSize: 13, fontWeight: '600', letterSpacing: 1.3 },
  name: { fontFamily: fonts.body, fontSize: 20, lineHeight: 25, fontWeight: '800', marginBottom: 2 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4, gap: space.s, flexWrap: 'wrap' },
  k: { fontFamily: fonts.display, fontSize: 12, fontWeight: '600', letterSpacing: 1.2 },
  v: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  pace: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '700', marginTop: 2 },
  fee: { fontFamily: fonts.body, fontSize: 14 },
});
