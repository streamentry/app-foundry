import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { allowanceFraction, allowanceLabel, allowanceSummary, roomSubtotal, type Room } from '../domain/index.ts';
import { Gauge, RoomGlyph } from './display';
import { money } from './format';
import { IconButton } from './components';
import { fonts, ROOM_ICON, space, tabular, useWalkTheme } from './theme';

/** A room in walk order: pictogram, name, subtotal, a gauge of its allowances, and move up and down keys. */
export function RoomCard({ room, currency, onOpen, onUp, onDown }: {
  room: Room; currency: string; onOpen: () => void; onUp?: () => void; onDown?: () => void;
}) {
  const { p } = useWalkTheme();
  const allowances = allowanceSummary(room.lines);
  const priced = room.lines.length > 0;
  const spine = allowances.state === 'over' ? p.over : priced ? p.accent : p.pending;
  const subtotal = money(roomSubtotal(room), currency);
  const lineText = priced ? `${room.lines.length} ${room.lines.length === 1 ? 'line' : 'lines'}` : 'Not priced yet';
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule, borderStartColor: spine }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${room.name}, ${subtotal}, ${lineText}`}
        accessibilityHint="Opens the room"
        onPress={onOpen}
        style={({ pressed }) => [styles.main, { opacity: pressed ? 0.85 : 1 }]}
      >
        <View style={styles.top}>
          <RoomGlyph icon={ROOM_ICON[room.kind]} />
          <View style={styles.flex}>
            <Text numberOfLines={2} style={[styles.name, { color: p.ink }]}>{room.name}</Text>
            <View style={styles.lineRow}>
              <Icon name={priced ? 'list' : 'todo'} size={14} color={priced ? p.muted : p.pending} />
              <Text style={[styles.lines, { color: priced ? p.muted : p.pending }]}>{lineText}</Text>
            </View>
          </View>
          <Text style={[styles.subtotal, tabular, { color: p.ink }]} numberOfLines={1}>{subtotal}</Text>
        </View>
        {allowances.state !== 'none' ? (
          <View style={styles.gauge}>
            <Gauge fraction={allowanceFraction(allowances)} state={allowances.state} label={allowanceLabel(allowances, currency)} />
          </View>
        ) : null}
      </Pressable>
      {onUp || onDown ? (
        <View style={styles.moves}>
          <IconButton icon="chevronUp" well={false} tone="muted" label={`Move ${room.name} up`} onPress={onUp ?? (() => undefined)} disabled={!onUp} />
          <IconButton icon="chevronDown" well={false} tone="muted" label={`Move ${room.name} down`} onPress={onDown ?? (() => undefined)} disabled={!onDown} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  card: { flexDirection: 'row', borderWidth: 1, borderStartWidth: 6, borderRadius: 16, marginBottom: space.l, overflow: 'hidden' },
  main: { flex: 1, padding: space.l },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  name: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 27, fontWeight: '700' },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  lines: { fontFamily: fonts.body, fontSize: 14 },
  subtotal: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  gauge: { marginTop: space.m },
  moves: { justifyContent: 'center', paddingEnd: space.xs },
});
