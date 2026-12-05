import { Pressable, StyleSheet, Text, View } from 'react-native';
import { allowanceFraction, allowanceSummary, CATEGORY_LABELS, formatQuantity, lineAllowanceLabel, lineTotal, type Line } from '../domain/index.ts';
import { Button } from './components';
import { Gauge } from './display';
import { money } from './format';
import { fonts, space, tabular, useWalkTheme } from './theme';

/** One priced line. Allowance lines add a gauge in words and a key to record the client's selection. */
export function LineRow({ line, currency, onEdit, onSelect }: {
  line: Line; currency: string; onEdit?: () => void; onSelect?: () => void;
}) {
  const { p } = useWalkTheme();
  const total = money(lineTotal(line), currency);
  const math = `${formatQuantity(line.qtyHundredths)}${line.unit ? ` ${line.unit}` : ''} × ${money(line.unitCostMinor, currency)}`;
  const summary = allowanceSummary([line]);
  const body = (
    <View style={styles.top}>
      <View style={styles.flex}>
        <Text style={[styles.desc, { color: p.ink }]}>{line.description}</Text>
        <Text style={[styles.meta, { color: p.muted }]}>{CATEGORY_LABELS[line.category]}</Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{math}</Text>
      </View>
      <Text style={[styles.total, tabular, { color: p.ink }]}>{total}</Text>
    </View>
  );
  return (
    <View style={[styles.row, { backgroundColor: p.panel, borderColor: p.rule }]}>
      {onEdit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${line.description}, ${total}`}
          accessibilityHint="Edits this line"
          onPress={onEdit}
          style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
        >
          {body}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={`${line.description}, ${math}, ${total}`}>{body}</View>
      )}
      {line.allowanceMinor !== null ? (
        <View style={styles.allowance}>
          <Text style={[styles.meta, tabular, { color: p.muted }]}>
            {line.selection ? `Chosen: ${line.selection.item} (${line.selection.selectedOn})` : `Allowance ${money(line.allowanceMinor, currency)}`}
          </Text>
          <Gauge fraction={allowanceFraction(summary)} state={summary.state} label={lineAllowanceLabel(line, currency)} />
          {onSelect ? (
            <Button
              kind="quiet"
              icon={line.selection ? 'edit' : 'add'}
              label={line.selection ? 'Change choice' : 'Record choice'}
              accessibilityLabel={`${line.selection ? 'Change' : 'Record'} the client's choice for ${line.description}`}
              onPress={onSelect}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { borderWidth: 1, borderRadius: 14, padding: space.l, marginBottom: space.m },
  top: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start' },
  desc: { fontFamily: fonts.label, fontSize: 17, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
  total: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  allowance: { marginTop: space.m, gap: space.xs },
});
