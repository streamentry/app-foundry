import { Pressable, StyleSheet, Text, View } from 'react-native';
import { quoteLabel, quotePaintableH, quoteTotals, areaText, type DecimalSep, type Quote } from '../domain/index.ts';
import { StatusChip } from './components';
import { money } from './format';
import { RoomPictogram } from './RoomPictogram';
import { fonts, space, tabular, useBidTheme } from './theme';

/** Home card: customer, address, the total big, status chip with symbol and word. */
export function QuoteCard({ quote, sep, onPress }: { quote: Quote; sep: DecimalSep; onPress: () => void }) {
  const { p } = useBidTheme();
  const total = money(quoteTotals(quote).totalMinor, quote.currency);
  const rooms = `${quote.rooms.length} ${quote.rooms.length === 1 ? 'room' : 'rooms'}, ${areaText(quotePaintableH(quote), quote.unit, sep)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${quoteLabel(quote)}, ${quote.customerName}, total ${total}, ${quote.status}, ${rooms}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <RoomPictogram walls ceiling={quote.rooms.length > 0} size={52} />
      <View style={styles.main}>
        <Text numberOfLines={1} style={[styles.ref, tabular, { color: p.muted }]}>{quoteLabel(quote)}</Text>
        <Text numberOfLines={1} style={[styles.name, { color: p.ink }]}>{quote.customerName}</Text>
        {quote.address ? <Text numberOfLines={1} style={[styles.meta, { color: p.muted }]}>{quote.address.split('\n')[0]}</Text> : null}
        <Text style={[styles.meta, { color: p.muted }]}>{rooms}</Text>
      </View>
      <View style={styles.end}>
        <Text style={[styles.total, tabular, { color: p.ink }]}>{total}</Text>
        <StatusChip status={quote.status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 88, borderWidth: 1, borderRadius: 14, padding: space.m, marginBottom: space.m, flexDirection: 'row', alignItems: 'center', gap: space.m },
  main: { flex: 1 },
  ref: { fontFamily: fonts.body, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  name: { fontFamily: fonts.heading, fontSize: 18, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
  end: { alignItems: 'flex-end', gap: space.xs },
  total: { fontFamily: fonts.heading, fontSize: 20, fontWeight: '700' },
});
