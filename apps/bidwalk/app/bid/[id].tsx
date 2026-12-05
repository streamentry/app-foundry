import type { ReactNode } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { canDelete, canEditScope, type Bid } from '../../src/domain/index.ts';
import { useBid, type BidEntry } from '../../src/state/AppState';
import { BidHeader, RecordCard, TotalsBlock } from '../../src/ui/BidSections';
import { Banner, Body, Button, EmptyState, IconButton, Screen, SectionLabel } from '../../src/ui/components';
import { RoomCard } from '../../src/ui/RoomCard';
import { useBidActions } from '../../src/ui/useBidActions';
import { fonts, space, useWalkTheme } from '../../src/ui/theme';

type Actions = ReturnType<typeof useBidActions>;

const addRoom = (bid: Bid) => router.push({ pathname: '/room-form', params: { bidId: bid.id } });
const openRoom = (bid: Bid, id: string) => router.push({ pathname: '/room/[id]', params: { id, bidId: bid.id } });

function Rooms({ bid, actions }: { bid: Bid; actions: Actions }) {
  const editable = canEditScope(bid);
  const last = bid.rooms.length - 1;
  return (
    <>
      <SectionLabel
        icon="door"
        right={editable && bid.status !== 'draft' ? <IconButton icon="add" label="Add room" onPress={() => addRoom(bid)} /> : undefined}
      >
        Rooms
      </SectionLabel>
      {bid.rooms.length === 0 ? (
        <EmptyState icon="door" title="No rooms yet">
          {editable ? <Button icon="add" label="Add room" accessibilityLabel="Add the first room" onPress={() => addRoom(bid)} /> : null}
        </EmptyState>
      ) : null}
      {bid.rooms.map((room, i) => (
        <RoomCard
          key={room.id}
          room={room}
          currency={bid.currency}
          onOpen={() => openRoom(bid, room.id)}
          onUp={editable && i > 0 ? () => actions.move(room.id, -1) : undefined}
          onDown={editable && i < last ? () => actions.move(room.id, 1) : undefined}
        />
      ))}
    </>
  );
}

function StatusActions({ bid, actions }: { bid: Bid; actions: Actions }) {
  const reason = (mode: 'decline' | 'void') => router.push({ pathname: '/reason-form', params: { bidId: bid.id, mode } });
  return (
    <>
      <SectionLabel icon="document">Status</SectionLabel>
      <RecordCard bid={bid} />
      {bid.status === 'accepted' ? (
        <Banner text="An accepted bid is final. Changes after acceptance are tracked as change orders elsewhere." />
      ) : null}
      {bid.status === 'draft' ? <Button kind="quiet" icon="document" label="Present bid" accessibilityLabel="Mark this bid as presented to the client" onPress={actions.present} /> : null}
      {bid.status === 'presented' ? <Button kind="quiet" icon="close" label="Mark declined" accessibilityLabel="Record that the client declined" onPress={() => reason('decline')} /> : null}
      {bid.status === 'draft' || bid.status === 'presented' || bid.status === 'declined' ? (
        <Button kind="quiet" icon="void" label="Void bid" accessibilityLabel="Void this bid with a reason" onPress={() => reason('void')} />
      ) : null}
      {canDelete(bid) ? <Button kind="danger" icon="delete" label="Delete draft" accessibilityLabel="Delete this draft" onPress={actions.deleteDraft} /> : null}
    </>
  );
}

/** The one dominant action for the bid's status, or nothing while an empty draft shows its own button. */
function footerFor(bid: Bid, actions: Actions): ReactNode {
  if (bid.status === 'draft') {
    return bid.rooms.length > 0 ? <Button icon="add" label="Add room" accessibilityLabel="Add a room" onPress={() => addRoom(bid)} /> : undefined;
  }
  if (bid.status === 'presented') {
    return <Button icon="ok" label="Record acceptance" accessibilityLabel="Record that the client accepted" onPress={() => router.push({ pathname: '/accept-form', params: { bidId: bid.id } })} />;
  }
  return <Button icon="share" label="Share PDF" accessibilityLabel="Share the bid or selections as a PDF" onPress={actions.share} />;
}

function BidBody({ entry }: { entry: BidEntry }) {
  const { p } = useWalkTheme();
  const { bid, summary } = entry;
  const actions = useBidActions(bid);
  const editable = canEditScope(bid);
  return (
    <Screen footer={footerFor(bid, actions)}>
      <View style={styles.iconRow}>
        {editable ? <IconButton icon="edit" label={`Edit ${bid.title} details`} onPress={() => router.push({ pathname: '/bid-form', params: { id: bid.id } })} /> : null}
        <IconButton icon="share" label="Share as PDF" onPress={actions.share} />
      </View>
      {actions.message ? <Banner tone={actions.message.tone} text={actions.message.text} onDismiss={() => actions.setMessage(null)} /> : null}
      <BidHeader bid={bid} summary={summary} />
      <Rooms bid={bid} actions={actions} />
      <SectionLabel icon="receipt">Totals</SectionLabel>
      <TotalsBlock bid={bid} summary={summary} />
      <Text style={[styles.hint, { color: p.muted }]}>Tap a figure to see how it was worked out.</Text>
      <StatusActions bid={bid} actions={actions} />
    </Screen>
  );
}

export default function BidScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useBid(id);
  if (!entry) return <Screen><Body muted>This bid is no longer here.</Body></Screen>;
  return <BidBody entry={entry} />;
}

const styles = StyleSheet.create({
  iconRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.s, marginBottom: space.s },
  hint: { fontFamily: fonts.body, fontSize: 13, marginTop: space.s },
});
