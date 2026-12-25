import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useKept } from '../keep/store.ts';
import { acceptNudges, declineNudges } from '../phone/bell.ts';
import { useLook } from './look.ts';
import { SideButton } from './press.tsx';
import { Type } from './Type.tsx';

export const phoneSaysNo = (): void =>
  Alert.alert('The phone holds them back', 'Allow notifications for Zoneflag in its settings.');

/** Asked once, after the first finished walk, and never again after an answer. */
export function NudgeOffer() {
  const look = useLook();
  const { memory } = useKept();
  const [busy, setBusy] = useState(false);
  if (memory.answer !== null) return null;
  return (
    <View style={{ backgroundColor: look.panel, borderRadius: 14, padding: 14, gap: 6 }}>
      <Type cut="strong">Shall the yard speak up?</Type>
      <Type cut="small" hue="soft">
        When a problem stays open or a date of yours comes round. One a day at the very most.
      </Type>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <SideButton
          icon="bell"
          label="Nudge me"
          off={busy}
          onPress={() => {
            setBusy(true);
            acceptNudges().then(
              (granted) => {
                setBusy(false);
                if (!granted) phoneSaysNo();
              },
              () => setBusy(false),
            );
          }}
        />
        <SideButton icon="close" label="No thanks" hue="ink" off={busy} onPress={declineNudges} />
      </View>
    </View>
  );
}
