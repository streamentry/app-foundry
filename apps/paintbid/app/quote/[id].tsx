import { router, useLocalSearchParams } from 'expo-router';
import { Banner, Body, Button, EmptyState, IconButton, Screen, SectionLabel } from '../../src/ui/components';
import { barAction, QuoteActions } from '../../src/ui/QuoteActions';
import { QuoteHeader, RecordCard, TotalsBar } from '../../src/ui/QuoteParts';
import { RoomCard } from '../../src/ui/RoomCard';
import { useRecords } from '../../src/state/AppState';
import { useRunner } from '../../src/ui/useRunner';

export default function QuoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { quotes, settings, today, sep, refresh } = useRecords();
  const { message, setMessage, run } = useRunner();
  const quote = quotes.find((q) => q.id === id);
  if (!quote) return <Screen><Body>This quote no longer exists.</Body></Screen>;
  const ctx = { quote, settings, today, refresh, run };
  const draft = quote.status === 'draft';
  const addRoom = () => router.push({ pathname: '/room-form', params: { quoteId: quote.id } });
  const modeText = quote.laborMode ? 'Priced by labor hours' : 'Priced by area';

  return (
    <Screen footer={<TotalsBar quote={quote} action={barAction(ctx)} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <QuoteHeader quote={quote} sep={sep} />
      <RecordCard quote={quote} />
      <SectionLabel right={draft ? <IconButton icon="money" label="Rates and paint" hint={`${modeText}. Opens your prices and paint`} onPress={() => router.push({ pathname: '/rates-form', params: { id: quote.id } })} /> : undefined}>
        Rooms
      </SectionLabel>
      {quote.rooms.length === 0 ? (
        <EmptyState icon="home" title="No rooms yet">
          {draft ? <Button label="Add room" icon="add" onPress={addRoom} /> : null}
        </EmptyState>
      ) : quote.rooms.map((r) => (
        <RoomCard key={r.id} room={r} quote={quote} sep={sep} onEdit={draft ? () => router.push({ pathname: '/room-form', params: { quoteId: quote.id, roomId: r.id } }) : undefined} />
      ))}
      <QuoteActions {...ctx} />
      <Body muted>{modeText}</Body>
    </Screen>
  );
}
