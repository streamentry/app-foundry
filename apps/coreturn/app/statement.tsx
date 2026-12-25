import { useState } from 'react';
import { Alert, Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { useBoard } from '../src/keep/store.ts';
import { statement } from '../src/logic/statement.ts';
import { Page } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { usePaint, useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Gone } from '../src/views/Gone.tsx';

/** What will be sent, word for word. Large enough to turn the phone around at the counter. */
export default function StatementPage() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { shop, prefs } = useBoard();
  const paint = usePaint();
  const track = useTrack();
  const today = useToday();
  const [busy, setBusy] = useState(false);
  if (!shop.suppliers.some((s) => s.id === id)) return <Gone />;
  const text = statement({
    shop,
    supplierId: id,
    today,
    coin: prefs.coin,
    business: prefs.business,
  });
  const send = async (): Promise<void> => {
    setBusy(true);
    try {
      const { action } = await Share.share({ message: text });
      if (action === Share.sharedAction) track('feature_used', { feature: 'statement_shared' });
    } catch {
      Alert.alert('Not sent', 'The share sheet did not open. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page
      foot={
        <PushButton
          label="Send text"
          icon="share"
          look="hazard"
          wide
          disabled={busy}
          onPress={() => void send()}
        />
      }
    >
      <View
        style={{
          padding: 18,
          backgroundColor: paint.tag,
          borderTopWidth: 6,
          borderTopColor: paint.slab,
        }}
      >
        <Txt selectable>{text}</Txt>
      </View>
      <Txt kind="small" tone="dim">
        Holds what you entered, nothing the supplier confirmed. Vehicles and notes stay out of it.
      </Txt>
    </Page>
  );
}
