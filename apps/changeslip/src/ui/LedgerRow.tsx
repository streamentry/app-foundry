import { Pressable, StyleSheet, Text, View } from 'react-native';
import { deletedLabel, formatCoNumber, STATUS_LABELS, type LedgerRow as Row } from '../domain/index.ts';
import { money, signedMoney } from './format';
import { Amount, StatusStamp } from './slip';
import { fonts, MIN_TARGET, space, tabular, useSlipTheme } from './theme';

/** A ledger line: counted amounts are bold with the running revised sum; the rest are greyed and say "not counted". */
export function LedgerLine({ row, currency, onPress }: { row: Row; currency: string; onPress: (coId: string) => void }) {
  const { p } = useSlipTheme();
  if (row.kind === 'deleted') {
    return (
      <View
        accessible
        accessibilityLabel={`${deletedLabel(row.number)} on ${row.tombstone.deletedOn}. This number is skipped and never reused.`}
        style={[styles.line, { borderBottomColor: p.rule }]}
      >
        <Text style={[styles.number, { color: p.muted }]}>{formatCoNumber(row.number)}</Text>
        <Text style={[styles.deleted, { color: p.muted }]}>{`${deletedLabel(row.number)}, ${row.tombstone.deletedOn}`}</Text>
      </View>
    );
  }
  const { co, counted, signedMinor, runningMinor } = row;
  const ink = counted ? p.ink : p.muted;
  const amount = signedMoney(signedMinor, currency);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatCoNumber(co.number)}, ${co.title}. ${STATUS_LABELS[co.status].toLowerCase()}. ${amount}, ${counted ? `counted, revised sum ${money(runningMinor, currency)}` : 'not counted'}.`}
      onPress={() => onPress(co.id)}
      style={({ pressed }) => [styles.line, { borderBottomColor: p.rule, opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={[styles.number, { color: ink }]}>{formatCoNumber(co.number)}</Text>
      <View style={styles.middle}>
        <Text style={[styles.title, { color: ink }]}>{co.title}</Text>
        <StatusStamp status={co.status} />
      </View>
      <View style={styles.amounts}>
        <Amount text={amount} size={16} color={ink} />
        <Text style={[styles.sub, tabular, { color: p.muted }]}>{counted ? money(runningMinor, currency) : 'not counted'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: MIN_TARGET + 20, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderBottomWidth: 1, borderStyle: 'dashed' },
  number: { width: 74, fontFamily: fonts.mono, fontSize: 15, fontWeight: '800' },
  middle: { flex: 1, gap: space.xs },
  title: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  deleted: { flex: 1, fontFamily: fonts.mono, fontSize: 14, fontStyle: 'italic' },
  amounts: { minWidth: 110, maxWidth: 150, alignItems: 'flex-end' },
  sub: { fontFamily: fonts.mono, fontSize: 12, marginTop: 2 },
});
