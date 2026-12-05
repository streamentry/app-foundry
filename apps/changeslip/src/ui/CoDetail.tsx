import { StyleSheet, Text, View } from 'react-native';
import {
  formatCoNumber, formatQuantity, formatRatePercent, lineTotalMinor, METHOD_LABELS, REASON_LABELS, totalsOf,
  type ChangeOrder, type Project, type ProjectSummary,
} from '../domain/index.ts';
import { Body, SectionLabel } from './components';
import { money, signedMoney } from './format';
import { Amount, Row, Slip, StatusStamp } from './slip';
import { fonts, space, useSlipTheme } from './theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The slip itself: number, status stamp, title, reason, dates and the description of the change. */
export function SlipFace({ co, project }: { co: ChangeOrder; project: Project }) {
  const { p } = useSlipTheme();
  return (
    <Slip>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={[styles.number, { color: p.ink }]}>{formatCoNumber(co.number)}</Text>
        <StatusStamp status={co.status} large />
      </View>
      <Text style={[styles.title, { color: p.ink }]}>{co.title}</Text>
      <Text style={[styles.meta, { color: p.muted }]}>
        {`${project.name}${project.client ? `, ${project.client}` : ''}\nCreated ${co.createdOn}. Reason: ${REASON_LABELS[co.reason]}. Time impact: ${plural(co.timeImpactDays, 'day', 'days')}.`}
      </Text>
      {co.description ? <Body>{co.description}</Body> : null}
    </Slip>
  );
}

/** Line items with quantity, unit price and total, then subtotal, tax and the (signed) total. */
export function LinesBlock({ co, currency }: { co: ChangeOrder; currency: string }) {
  const { p } = useSlipTheme();
  const t = totalsOf(co);
  return (
    <View>
      <SectionLabel>Line items</SectionLabel>
      {co.lines.length === 0 ? <Body muted>No line items yet.</Body> : null}
      {co.lines.map((l) => (
        <View key={l.id} style={[styles.line, { borderBottomColor: p.rule }]} accessible
          accessibilityLabel={`${l.description}, ${formatQuantity(l.qtyHundredths)} ${l.unit} at ${money(l.unitPriceMinor, currency)}, total ${money(lineTotalMinor(l.qtyHundredths, l.unitPriceMinor), currency)}`}>
          <View style={styles.lineText}>
            <Text style={[styles.lineTitle, { color: p.ink }]}>{l.description}</Text>
            <Text style={[styles.meta, { color: p.muted }]}>{`${formatQuantity(l.qtyHundredths)} ${l.unit} x ${money(l.unitPriceMinor, currency)}`}</Text>
          </View>
          <Amount text={money(lineTotalMinor(l.qtyHundredths, l.unitPriceMinor), currency)} size={16} />
        </View>
      ))}
      <Row label="Subtotal" value={money(t.subtotal, currency)} />
      {co.taxBps > 0 ? <Row label={`Tax ${formatRatePercent(co.taxBps)}%`} value={money(t.tax, currency)} /> : null}
      <Row label={co.isCredit ? 'Credit, reduces the contract sum' : 'Change order total'} value={money(t.signed, currency)} strong />
    </View>
  );
}

/** Original contract, approved changes and the revised sum; for an open slip, the sum if it were approved. */
export function SumBlock({ co, summary }: { co: ChangeOrder; summary: ProjectSummary }) {
  const c = summary.project.currency;
  const open = co.status === 'draft' || co.status === 'sent';
  return (
    <View>
      <SectionLabel>Contract sum</SectionLabel>
      <Row label="Original contract" value={money(summary.originalMinor, c)} />
      <Row label="Approved changes to date" value={signedMoney(summary.approvedMinor, c)} />
      <Row label="Revised contract sum" value={money(summary.revisedMinor, c)} strong />
      {open ? <Row label="If this change order is approved" value={money(summary.revisedMinor + totalsOf(co).signed, c)} muted /> : null}
    </View>
  );
}

/** Sent date, the approval record (not an electronic signature), rejection and void records. */
export function RecordsBlock({ co }: { co: ChangeOrder }) {
  const { p } = useSlipTheme();
  const none = !co.sentOn && !co.approval && !co.rejection && !co.voided;
  if (none) return null;
  return (
    <View>
      <SectionLabel>Records</SectionLabel>
      {co.sentOn ? <Body>{`Sent on ${co.sentOn}.`}</Body> : null}
      {co.approval ? (
        <View style={[styles.record, { borderColor: p.approved }]} accessible>
          <Text style={[styles.recordTitle, { color: p.ink }]}>Approval record, not an electronic signature</Text>
          <Body>{`${co.approval.approverName}, ${co.approval.approvedOn}, ${METHOD_LABELS[co.approval.method]}.`}</Body>
          {co.approval.note ? <Body muted>{co.approval.note}</Body> : null}
        </View>
      ) : null}
      {co.rejection ? (
        <View style={[styles.record, { borderColor: p.rejected }]} accessible>
          <Text style={[styles.recordTitle, { color: p.ink }]}>{`Rejected on ${co.rejection.rejectedOn}`}</Text>
          {co.rejection.note ? <Body muted>{co.rejection.note}</Body> : null}
        </View>
      ) : null}
      {co.voided ? (
        <View style={[styles.record, { borderColor: p.void }]} accessible>
          <Text style={[styles.recordTitle, { color: p.ink }]}>{`Void since ${co.voided.voidedOn}`}</Text>
          <Body muted>{co.voided.reason}</Body>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, marginBottom: space.m },
  number: { fontFamily: fonts.mono, fontSize: 32, fontWeight: '800' },
  title: { fontFamily: fonts.heading, fontSize: 20, fontWeight: '800', marginBottom: space.xs },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginBottom: space.s },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderBottomWidth: 1, borderStyle: 'dashed' },
  lineText: { flex: 1 },
  lineTitle: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  record: { borderWidth: 2, borderRadius: 2, padding: space.m, marginBottom: space.m },
  recordTitle: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', marginBottom: space.xs },
});
