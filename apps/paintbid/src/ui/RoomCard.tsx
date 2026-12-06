import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { areaText, explainRoom, formatQuantity, roomFigures, roomPricing, roomShares, UNIT_LABELS, type DecimalSep, type Quote, type Room } from '../domain/index.ts';
import { IconButton } from './components';
import { money } from './format';
import { RoomPictogram } from './RoomPictogram';
import { ShareBar } from './ShareBar';
import { fonts, space, tabular, useBidTheme } from './theme';
import { useCountUp } from './useCountUp';

/** A room: pictogram, a big paintable-area figure, the price and a share bar. Tap the figure for its formulas. */
export function RoomCard({ room, quote, sep, onEdit }: { room: Room; quote: Quote; sep: DecimalSep; onEdit?: () => void }) {
  const { p } = useBidTheme();
  const [open, setOpen] = useState(false);
  const f = roomFigures(room);
  const price = roomPricing(room, quote).total;
  const shares = roomShares(room, quote);
  const animated = useCountUp(f.paintableH);
  const area = formatQuantity(animated, sep);
  const unit = UNIT_LABELS[quote.unit].area;
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.row}>
        <RoomPictogram walls={room.surfaces.walls.on} ceiling={room.surfaces.ceiling.on} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${room.name}, ${areaText(f.paintableH, quote.unit, sep)} paintable, ${money(price, quote.currency)}`}
          accessibilityHint={open ? 'Hides the formulas' : 'Shows the formulas'}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
          style={styles.main}
        >
          <Text numberOfLines={1} style={[styles.name, { color: p.muted }]}>{room.name}</Text>
          <Text style={[styles.area, tabular, { color: p.ink }]}>{area}<Text style={[styles.unit, { color: p.muted }]}>{` ${unit}`}</Text></Text>
          <Text style={[styles.price, tabular, { color: p.accent }]}>{money(price, quote.currency)}</Text>
        </Pressable>
        <View style={styles.side}>
          {onEdit ? <IconButton icon="edit" label={`Edit ${room.name}`} onPress={onEdit} /> : null}
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={18} color={p.muted} />
        </View>
      </View>
      {shares ? <ShareBar shares={shares} /> : null}
      {open ? (
        <View style={[styles.formulas, { borderTopColor: p.rule }]}>
          {explainRoom(room, quote, sep).map((l) => (
            <View key={l.label} accessible accessibilityLabel={`${l.label}: ${l.value}. ${l.formula}`} style={styles.formula}>
              <Text style={[styles.fLabel, { color: p.ink }]}>{l.label}<Text style={tabular}>{`  ${l.value}`}</Text></Text>
              <Text style={[styles.fText, tabular, { color: p.muted }]}>{l.formula}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: space.m, marginBottom: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  main: { flex: 1, minHeight: 56, justifyContent: 'center' },
  name: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  area: { fontFamily: fonts.heading, fontSize: 28, fontWeight: '700' },
  unit: { fontSize: 15, fontWeight: '600' },
  price: { fontFamily: fonts.body, fontSize: 16, fontWeight: '700' },
  side: { alignItems: 'center', gap: space.xs },
  formulas: { marginTop: space.m, paddingTop: space.s, borderTopWidth: 1, gap: space.s },
  formula: { gap: 2 },
  fLabel: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  fText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
});
