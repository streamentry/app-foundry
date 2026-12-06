import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { quarterLabel, type QuarterTotals } from '../domain/index.ts';
import { money, spoken } from './format';
import { microLabel, mono, space, useLedgerTheme } from './theme';
import { ZigZag } from './ZigZag';

interface Props {
  readonly start: string;
  readonly fiscalStartMonth: number;
  readonly totals: QuarterTotals;
  readonly closed: boolean;
  readonly currency: string;
  readonly onPress: (start: string) => void;
}

/** The torn edge at the end of a quarter, carrying that quarter's subtotals. */
export function TearRow({ start, fiscalStartMonth, totals, closed, currency, onPress }: Props) {
  const { p } = useLedgerTheme();
  const label = quarterLabel(start, fiscalStartMonth);
  const spokenText = `${label} ${closed ? 'closed' : 'open'}. Income ${spoken(totals.incomeNetMinor, currency)}, expenses ${spoken(totals.expenseNetMinor, currency)}, tax collected minus paid ${spoken(totals.taxPositionMinor, currency)}.`;
  return (
    <View>
      <ZigZag color={p.well} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spokenText}
        accessibilityHint="Opens the quarter"
        onPress={() => onPress(start)}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.rule : p.well }]}
      >
        <View style={styles.head}>
          <Icon name={closed ? 'locked' : 'calendar'} size={16} color={p.accent} weight="semibold" />
          <Text style={[microLabel, { color: p.ink }]}>{`${label} ${closed ? 'closed' : 'subtotals'}`}</Text>
        </View>
        <View style={styles.figures}>
          <Text style={[mono, styles.fig, { color: p.income }]} numberOfLines={1}>{`In ${money(totals.incomeNetMinor, currency)}`}</Text>
          <Text style={[mono, styles.fig, { color: p.expense }]} numberOfLines={1}>{`Out ${money(-totals.expenseNetMinor, currency)}`}</Text>
          <Text style={[mono, styles.fig, { color: p.ink }]} numberOfLines={1}>{`Tax ${money(totals.taxPositionMinor, currency)}`}</Text>
        </View>
      </Pressable>
      <ZigZag color={p.canvas} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: space.s, gap: space.xs, minHeight: 56 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  figures: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, rowGap: 2 },
  fig: { fontSize: 13 },
});
