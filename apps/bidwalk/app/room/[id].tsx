import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  allowanceFraction, allowanceLabel, allowanceSummary, canEditScope, canRecordSelection, findRoom, removeRoom, roomFormula, roomSubtotal,
  type Bid, type Room,
} from '../../src/domain/index.ts';
import { useBid, useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, EmptyState, IconButton, Screen, SectionLabel } from '../../src/ui/components';
import { FigureRow, Gauge, RoomGlyph } from '../../src/ui/display';
import { money } from '../../src/ui/format';
import { LineRow } from '../../src/ui/LineRow';
import { fonts, ROOM_ICON, space, tabular, useWalkTheme } from '../../src/ui/theme';
import { useRunner } from '../../src/ui/useRunner';

function RoomHeader({ bid, room }: { bid: Bid; room: Room }) {
  const { p } = useWalkTheme();
  const allowances = allowanceSummary(room.lines);
  const subtotal = money(roomSubtotal(room), bid.currency);
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <RoomGlyph icon={ROOM_ICON[room.kind]} size={64} />
        <View style={styles.flex}>
          <Text accessibilityRole="header" style={[styles.name, { color: p.ink }]}>{room.name}</Text>
          <Text style={[styles.sub, { color: p.muted }]}>{bid.title}</Text>
        </View>
      </View>
      <Text style={[styles.total, tabular, { color: p.ink }]} accessibilityLabel={`Room subtotal ${subtotal}`} numberOfLines={1} adjustsFontSizeToFit>{subtotal}</Text>
      {allowances.state !== 'none' ? (
        <View style={styles.gauge}>
          <Gauge fraction={allowanceFraction(allowances)} state={allowances.state} label={allowanceLabel(allowances, bid.currency)} />
        </View>
      ) : null}
    </View>
  );
}

function RoomBody({ bid, room }: { bid: Bid; room: Room }) {
  const { commit } = useRecords();
  const { message, setMessage, run } = useRunner();
  const editable = canEditScope(bid);
  const selectable = canRecordSelection(bid);
  const params = { bidId: bid.id, roomId: room.id };

  const deleteRoom = () => Alert.alert('Delete this room?', `${room.name} and its ${room.lines.length} lines will be removed from the bid.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => void run(async () => { await commit(removeRoom(bid, room.id)); router.back(); return null; }) },
  ]);

  return (
    <Screen footer={editable ? <Button icon="add" label="Add line" accessibilityLabel="Add a line to this room" onPress={() => router.push({ pathname: '/line-form', params })} /> : undefined}>
      <View style={styles.iconRow}>
        {editable ? <IconButton icon="edit" label={`Rename ${room.name}`} onPress={() => router.push({ pathname: '/room-form', params })} /> : null}
      </View>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <RoomHeader bid={bid} room={room} />
      <SectionLabel icon="list">Lines</SectionLabel>
      {room.lines.length === 0 ? (
        <EmptyState icon="receipt" title="No lines yet">
          {editable ? <Button icon="add" label="Add line" accessibilityLabel="Add the first line" onPress={() => router.push({ pathname: '/line-form', params })} /> : null}
        </EmptyState>
      ) : null}
      {room.lines.map((line) => (
        <LineRow
          key={line.id}
          line={line}
          currency={bid.currency}
          onEdit={editable ? () => router.push({ pathname: '/line-form', params: { ...params, lineId: line.id } }) : undefined}
          onSelect={selectable && line.allowanceMinor !== null ? () => router.push({ pathname: '/selection-form', params: { ...params, lineId: line.id } }) : undefined}
        />
      ))}
      {room.lines.length > 0 ? (
        <FigureRow figure={{ label: 'Room subtotal', amountMinor: roomSubtotal(room), formula: roomFormula(room) }} amount={money(roomSubtotal(room), bid.currency)} emphasis />
      ) : null}
      {!editable ? <Body muted>{bid.status === 'accepted' ? 'This bid is accepted. Lines are final; client choices can still be recorded.' : `This bid is ${bid.status}, so its lines are read-only.`}</Body> : null}
      {editable ? <Button kind="danger" icon="delete" label="Delete room" accessibilityLabel="Delete this room" onPress={deleteRoom} /> : null}
    </Screen>
  );
}

export default function RoomScreen() {
  const { id, bidId } = useLocalSearchParams<{ id: string; bidId: string }>();
  const entry = useBid(bidId);
  const room = entry ? findRoom(entry.bid, id) : null;
  if (!entry || !room) return <Screen><Body muted>This room is no longer here.</Body></Screen>;
  return <RoomBody bid={entry.bid} room={room} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space.xs },
  header: { marginBottom: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  name: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 36, fontWeight: '700' },
  sub: { fontFamily: fonts.body, fontSize: 15 },
  total: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 44, fontWeight: '700', marginTop: space.l },
  gauge: { marginTop: space.m },
  iconRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.s, marginBottom: space.s },
});
