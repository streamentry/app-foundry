import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { formatCurrency, formatRatePercent, METHOD_LABELS, type Decision, type EstimateLine, type Inspection, type Totals } from '../domain/index.ts';
import { Button, SectionLabel } from './components';
import { LineSummary } from './LineSummary';
import { fonts, space, tabular, useLiftTheme } from './theme';

const TITLES: Readonly<Record<Decision, string>> = { pending: 'Awaiting decision', approved: 'Approved', declined: 'Declined' };
const SECTION_ICON = { pending: 'soon', approved: 'done', declined: 'refuse' } as const;

function TotalsRows({ totals, inspection }: { totals: Totals; inspection: Inspection }) {
  const { p } = useLiftTheme();
  const m = (n: number) => formatCurrency(n, inspection.currency);
  return (
    <View accessible accessibilityLabel={`Subtotal ${m(totals.subtotal)}${inspection.taxBps > 0 ? `, tax ${m(totals.tax)}` : ''}, total ${m(totals.total)}`} style={styles.totals}>
      <Row label="Subtotal" value={m(totals.subtotal)} color={p.muted} />
      {inspection.taxBps > 0 ? <Row label={`Tax ${formatRatePercent(inspection.taxBps)}%`} value={m(totals.tax)} color={p.muted} /> : null}
      <Row label="Total" value={m(totals.total)} color={p.ink} strong />
    </View>
  );
}

function Row({ label, value, color, strong = false }: { label: string; value: string; color: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color }, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.rowValue, tabular, { color }, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

function PendingActions({ line, inspectionId }: { line: EstimateLine; inspectionId: string }) {
  const go = (mode: 'approved' | 'declined') => router.push({ pathname: '/decision', params: { inspectionId, lineId: line.id, mode } });
  return (
    <View style={styles.actions}>
      <View style={styles.flex}><Button kind="quiet" icon="done" label="Approve" accessibilityLabel={`Record approval for ${line.description}`} onPress={() => go('approved')} /></View>
      <View style={styles.flex}><Button kind="quiet" icon="refuse" label="Decline" accessibilityLabel={`Record decline for ${line.description}`} onPress={() => go('declined')} /></View>
    </View>
  );
}

function DecidedActions({ line, onReopen }: { line: EstimateLine; onReopen: (id: string) => void }) {
  const { p } = useLiftTheme();
  const r = line.record;
  const reopen = () => Alert.alert('Reopen this line?', 'The decision record is cleared and the line can be edited again.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reopen', style: 'destructive', onPress: () => onReopen(line.id) },
  ]);
  return (
    <View>
      {r ? <Text style={[styles.record, tabular, { color: p.muted }]}>{`${r.name}  ·  ${r.date}  ·  ${METHOD_LABELS[r.method]}${r.note ? `  ·  ${r.note}` : ''}`}</Text> : null}
      <Button kind="quiet" icon="undo" label="Reopen" accessibilityLabel={`Reopen ${line.description}`} onPress={reopen} />
    </View>
  );
}

interface BlockProps {
  readonly decision: Decision;
  readonly lines: readonly EstimateLine[];
  readonly totals: Totals;
  readonly inspection: Inspection;
  readonly onReopen: (id: string) => void;
}

/** One group of lines (awaiting, approved or declined) with its own subtotal, tax and total. Declined lines stay as history. */
export function LineBlock({ decision, lines, totals, inspection, onReopen }: BlockProps) {
  const { p } = useLiftTheme();
  if (lines.length === 0) return null;
  return (
    <View>
      <SectionLabel icon={SECTION_ICON[decision]}>{TITLES[decision]}</SectionLabel>
      <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
        {lines.map((l) => (
          <View key={l.id}>
            <LineSummary
              line={l}
              currency={inspection.currency}
              onPress={l.decision === 'pending' ? () => router.push({ pathname: '/line-form', params: { inspectionId: inspection.id, itemId: l.itemId ?? undefined, lineId: l.id } }) : undefined}
            />
            {l.decision === 'pending' ? <PendingActions line={l} inspectionId={inspection.id} /> : <DecidedActions line={l} onReopen={onReopen} />}
          </View>
        ))}
        <TotalsRows totals={totals} inspection={inspection} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: 14, paddingHorizontal: space.m, paddingTop: space.xs, paddingBottom: space.m },
  actions: { flexDirection: 'row', gap: space.s, marginBottom: space.s },
  record: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  totals: { marginTop: space.s, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.m },
  rowLabel: { fontFamily: fonts.body, fontSize: 14 },
  rowValue: { fontFamily: fonts.heading, fontSize: 14, fontWeight: '700' },
  strong: { fontSize: 17, fontWeight: '800' },
});
