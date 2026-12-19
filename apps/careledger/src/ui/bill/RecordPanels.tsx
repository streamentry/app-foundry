import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { dateLabel, OUTCOME_LABELS, PAY_LABELS, type Bill } from '../../domain/index.ts';
import { SectionLabel } from '../components';
import { money } from '../format';
import { RADIUS, space, tabular, useLedgerTheme } from '../theme';

function Panel({ icon, title, lines }: { icon: IconName; title: string; lines: readonly string[] }) {
  const { p } = useLedgerTheme();
  return (
    <View accessible accessibilityLabel={`${title}. ${lines.join('. ')}`} style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Icon name={icon} size={24} color={p.accent} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
        {lines.map((l) => <Text key={l} style={[tabular, styles.line, { color: p.muted }]}>{l}</Text>)}
      </View>
    </View>
  );
}

/** Payment, appeal outcome and void records. Read-only: a correction is a new note on the history. */
export function RecordPanels({ bill, currency }: { bill: Bill; currency: string }) {
  const { payment, outcome, voided } = bill;
  if (!payment && !outcome && !voided) return null;
  return (
    <>
      <SectionLabel icon="done">Records</SectionLabel>
      {payment ? (
        <Panel
          icon="ok"
          title={`Paid ${money(payment.amountMinor, currency)}`}
          lines={[`${dateLabel(payment.date)} - ${PAY_LABELS[payment.method]}`, ...(payment.note ? [payment.note] : []), 'A note of a payment made elsewhere']}
        />
      ) : null}
      {outcome ? <Panel icon="certificate" title={`Appeal outcome: ${OUTCOME_LABELS[outcome]}`} lines={['As the plan told the family']} /> : null}
      {voided ? <Panel icon="void" title={`Void on ${dateLabel(voided.on)}`} lines={[voided.reason]} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', gap: space.m, borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, marginBottom: space.s },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: '700' },
  line: { fontSize: 15, lineHeight: 21 },
});
