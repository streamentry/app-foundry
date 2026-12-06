import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { canEditStatement, mismatchMinor, mismatchView, type Bill, type MismatchKind } from '../../domain/index.ts';
import { IconButton, SectionLabel } from '../components';
import { money } from '../format';
import { RADIUS, space, tabular, useLedgerTheme, type LedgerPalette } from '../theme';

const ICON: Readonly<Record<MismatchKind, IconName>> = { more: 'warning', less: 'info', match: 'ok' };
const colorOf = (p: LedgerPalette, kind: MismatchKind): string => (kind === 'more' ? p.waiting : kind === 'less' ? p.accent : p.settled);

/** The statement the family typed in, and the difference with the bill in plain words. It never says the bill is wrong. */
export function StatementPanel({ bill, currency }: { bill: Bill; currency: string }) {
  const { p } = useLedgerTheme();
  const s = bill.statement;
  const editable = canEditStatement(bill.state);
  const diff = mismatchMinor(bill.askedMinor, s);
  const view = diff === null ? null : mismatchView(diff, currency);
  const rows: readonly (readonly [string, number])[] = s
    ? [['Billed', s.billedMinor], ['Plan allowed', s.allowedMinor], ['Plan paid', s.planPaidMinor], ['Your share', s.shareMinor]] : [];
  return (
    <>
      <SectionLabel
        icon="document"
        right={s && editable ? <IconButton icon="edit" label="Edit statement" onPress={() => router.push({ pathname: '/statement-form', params: { billId: bill.id } })} /> : undefined}
      >
        Statement from the plan
      </SectionLabel>
      {s ? (
        <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
          {rows.map(([label, value]) => (
            <View key={label} accessible accessibilityLabel={`${label}: ${money(value, currency)}`} style={styles.line}>
              <Text style={[styles.label, { color: p.muted }]}>{label}</Text>
              <Text style={[tabular, styles.value, { color: p.ink }]}>{money(value, currency)}</Text>
            </View>
          ))}
          {view ? (
            <View accessible accessibilityRole="summary" accessibilityLabel={view.text} style={[styles.verdict, { backgroundColor: p.well }]}>
              <Icon name={ICON[view.kind]} size={24} color={colorOf(p, view.kind)} />
              <Text style={[styles.sentence, { color: p.ink }]}>{view.text}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={[styles.panel, styles.none, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <Icon name="document" size={28} color={p.muted} />
          <Text style={[styles.sentence, { color: p.muted }]}>No statement typed in yet</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l },
  none: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  line: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
  label: { fontSize: 16, flexShrink: 1 },
  value: { fontSize: 17, fontWeight: '600' },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderRadius: RADIUS.chip, padding: space.m, marginTop: space.m },
  sentence: { flex: 1, fontSize: 17, lineHeight: 24 },
});
