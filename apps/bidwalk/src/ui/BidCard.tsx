import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatBidNumber } from '../domain/index.ts';
import type { BidEntry } from '../state/AppState';
import { RoomRing, StatusTag } from './display';
import { money } from './format';
import { fonts, space, tabular, useWalkTheme } from './theme';

/** A bid on the home list: the ring of priced rooms, the title, the total in 36pt serif, and what is still unpriced. */
export function BidCard({ entry, onPress }: { entry: BidEntry; onPress: () => void }) {
  const { p } = useWalkTheme();
  const { bid, summary } = entry;
  const unpriced = summary.roomCount - summary.pricedRooms;
  const total = money(summary.totals.total.amountMinor, bid.currency);
  const note = summary.roomCount === 0 ? 'No rooms yet' : unpriced === 0 ? 'Every room priced' : `${unpriced} ${unpriced === 1 ? 'room' : 'rooms'} still unpriced`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${bid.title}, ${formatBidNumber(bid.number)}, total ${total}, ${note}, ${bid.status}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.top}>
        <RoomRing priced={summary.pricedRooms} total={summary.roomCount} />
        <View style={styles.flex}>
          <Text numberOfLines={2} style={[styles.title, { color: p.ink }]}>{bid.title}</Text>
          <Text numberOfLines={1} style={[styles.meta, tabular, { color: p.muted }]}>
            {bid.client ? `${formatBidNumber(bid.number)} · ${bid.client}` : formatBidNumber(bid.number)}
          </Text>
          <StatusTag status={bid.status} />
        </View>
        <Icon name="chevronRight" size={18} color={p.muted} />
      </View>
      <Text style={[styles.total, tabular, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit>{total}</Text>
      <View style={styles.noteRow}>
        <Icon name={unpriced > 0 || summary.roomCount === 0 ? 'todo' : 'done'} size={15} color={unpriced > 0 || summary.roomCount === 0 ? p.pending : p.within} weight="semibold" />
        <Text style={[styles.note, { color: p.ink }]}>{note}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space.xs },
  card: { borderWidth: 1, borderRadius: 16, padding: space.l, marginBottom: space.l, gap: space.s },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  title: { fontFamily: fonts.serif, fontSize: 21, lineHeight: 26, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
  total: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 42, fontWeight: '700', marginTop: space.xs },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  note: { fontFamily: fonts.body, fontSize: 14 },
});
