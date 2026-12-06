import { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { amountsOf, formatEntryRef, KIND_LABELS, type Entry } from '../domain/index.ts';
import { longDate, money, shortDate, spoken } from './format';
import { useReduceMotion } from './motion';
import { categoryIcon, microLabel, mono, space, TAPE_LINE, useLedgerTheme } from './theme';

interface Props {
  readonly entry: Entry;
  readonly balanceMinor: number;
  readonly currency: string;
  readonly fresh: boolean;
  readonly onPress: (id: string) => void;
}

/** A new line feeds up onto the tape over 140 ms, like a till roll. With reduced motion it simply appears. */
function useFeed(fresh: boolean): Animated.Value {
  const reduce = useReduceMotion();
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!fresh || reduce) return;
    y.setValue(TAPE_LINE);
    Animated.timing(y, { toValue: 0, duration: 140, useNativeDriver: true }).start();
  }, [fresh, reduce, y]);
  return y;
}

function TapeRowView({ entry, balanceMinor, currency, fresh, onPress }: Props) {
  const { p } = useLedgerTheme();
  const { fontScale } = useWindowDimensions();
  const feed = useFeed(fresh);
  const stacked = fontScale >= 1.3;
  const isVoid = entry.status === 'void';
  const gross = amountsOf(entry).grossMinor;
  const signed = entry.kind === 'income' ? gross : -gross;
  const amountColor = isVoid ? p.void : entry.kind === 'income' ? p.income : p.expense;
  const strike = isVoid ? styles.strike : null;
  const label = [
    KIND_LABELS[entry.kind], entry.description, spoken(gross, currency), longDate(entry.date), formatEntryRef(entry.number),
    isVoid ? 'void' : `balance ${spoken(balanceMinor, currency)}`,
  ].join(', ');
  const amount = (
    <View style={styles.col}>
      <Text style={[mono, styles.figure, strike, { color: amountColor }]}>{money(signed, currency)}</Text>
    </View>
  );
  const balance = (
    <View style={styles.col}>
      {isVoid
        ? <Text style={[microLabel, { color: p.void }]}>Void</Text>
        : <Text style={[mono, styles.figure, { color: p.ink }]}>{money(balanceMinor, currency)}</Text>}
    </View>
  );
  return (
    <Animated.View style={{ transform: [{ translateY: feed }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens the entry"
        onPress={() => onPress(entry.id)}
        style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
      >
        <View style={[styles.dateCell, { borderEndColor: p.marginRule }]}>
          <Text style={[mono, styles.date, { color: p.muted }]}>{shortDate(entry.date)}</Text>
        </View>
        <View style={styles.body}>
          <View style={styles.line}>
            <Icon name={isVoid ? 'void' : categoryIcon(entry.categoryId)} size={18} color={isVoid ? p.void : p.accent} />
            <View style={styles.descCell}>
              <Text style={[styles.desc, strike, { color: isVoid ? p.void : p.ink }]} numberOfLines={stacked ? 2 : 1}>{entry.description}</Text>
              {entry.adjustsId ? <Text style={[styles.sub, { color: p.muted }]} numberOfLines={1}>Adjusting entry</Text> : null}
            </View>
            {stacked ? null : amount}
            {stacked ? null : balance}
          </View>
          {stacked ? <View style={styles.figures}>{amount}{balance}</View> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export const TapeRow = memo(TapeRowView);

const styles = StyleSheet.create({
  row: { minHeight: TAPE_LINE, flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: 1 },
  dateCell: { width: 62, justifyContent: 'center', paddingStart: 12, paddingEnd: 6, borderEndWidth: 2 },
  date: { fontSize: 12 },
  body: { flex: 1, justifyContent: 'center', paddingStart: space.s, paddingEnd: 12, paddingVertical: 4, gap: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  figures: { alignItems: 'flex-end', gap: 2 },
  descCell: { flex: 1 },
  desc: { fontSize: 15 },
  sub: { fontSize: 12 },
  col: { minWidth: 78, flexShrink: 0, alignItems: 'flex-end' },
  figure: { fontSize: 13, textAlign: 'auto' },
  strike: { textDecorationLine: 'line-through' },
});
