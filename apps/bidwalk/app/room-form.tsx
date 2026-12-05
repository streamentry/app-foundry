import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { findRoom, makeRoom, replaceRoom, addRoom, ROOM_KIND_LABELS, ROOM_STARTERS, type RoomKind } from '../src/domain/index.ts';
import { useBid, useRecords } from '../src/state/AppState';
import { Banner, Button, Choice, Field, PageHeader, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { ROOM_ICON } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

/** Add a room (pick a starter, then edit the name) or rename an existing one. */
export default function RoomForm() {
  const { bidId, roomId } = useLocalSearchParams<{ bidId: string; roomId?: string }>();
  const entry = useBid(bidId);
  const { commit } = useRecords();
  const room = entry && roomId ? findRoom(entry.bid, roomId) : null;
  const [kind, setKind] = useState<RoomKind>(room?.kind ?? 'kitchen');
  const [name, setName] = useState(room?.name ?? ROOM_KIND_LABELS.kitchen);
  const { message, busy, run } = useRunner();

  const pick = (next: RoomKind) => {
    // Follow the starter name only while the name is still a starter name the owner has not edited.
    const untouched = Object.values(ROOM_KIND_LABELS).includes(name);
    setKind(next);
    if (untouched) setName(ROOM_KIND_LABELS[next]);
  };

  const save = () => void run(async () => {
    if (!entry) throw new RangeError('That bid no longer exists');
    const id = room?.id ?? `room_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    const next = makeRoom({ id, kind, name, lines: room?.lines ?? [] });
    await commit(room ? replaceRoom(entry.bid, next) : addRoom(entry.bid, next));
    hapticSuccess();
    router.back();
    return null;
  });

  return (
    <Screen footer={<Button icon="save" label="Save room" accessibilityLabel="Save this room" onPress={save} disabled={busy || !entry} />}>
      <PageHeader icon={ROOM_ICON[kind]} reference={room ? 'EDIT ROOM' : 'NEW ROOM'} title={name.trim() || ROOM_KIND_LABELS[kind]} />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Choice label="Room type" options={ROOM_STARTERS} value={kind} onChange={pick} labels={ROOM_KIND_LABELS} icons={ROOM_ICON} />
      <Field icon="edit" label="Room name" value={name} onChangeText={setName} maxLength={80} help="Start from a type, then rename it." />
    </Screen>
  );
}
