import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useTrack } from '@foundry/telemetry';
import type { Hire } from '../core/hire.ts';
import { answerNudges } from '../device/bell.ts';
import { openPhoneSettings } from '../links.ts';
import { isDemo, useShelf } from '../shelf/store.ts';
import { IconButton, LineButton } from './Buttons.tsx';
import { useEdges, useTint } from './look.ts';
import { Say } from './Say.tsx';

/** Turns nudges on. The phone may still say no, and then says where that can be changed. */
export function useNudgesOn(): () => Promise<boolean> {
  const track = useTrack();
  return async () => {
    const granted = await answerNudges('yes');
    track('feature_used', { feature: granted ? 'nudges_on' : 'nudges_off' });
    if (!granted)
      Alert.alert('Nudges are off', 'This phone does not let Hireshot send them.', [
        { text: 'Leave off', style: 'cancel' },
        { text: 'Phone settings', onPress: openPhoneSettings },
      ]);
    return granted;
  };
}

/** Stands once on the page of a hire that is out, until it is taken or put away. It never comes back by itself. */
export function NudgeOffer({ hire }: { hire: Hire }) {
  const tint = useTint();
  const edges = useEdges();
  const { memory } = useShelf();
  const turnOn = useNudgesOn();
  const [busy, setBusy] = useState(false);
  if (isDemo || memory.answer !== null || hire.outDoneAt === null) return null;
  const take = (): void => {
    setBusy(true);
    void turnOn().finally(() => setBusy(false));
  };
  return (
    <View
      style={{
        ...edges,
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: tint.rule,
      }}
    >
      <View style={{ flex: 1, paddingVertical: 6 }}>
        <LineButton
          label="Nudge me"
          icon="bell"
          spoken="Nudge me the day before it goes back, and about an open deposit"
          busy={busy}
          onPress={take}
        />
        <Say kind="small" tone="dim">
          The day before it goes back. At most one a day.
        </Say>
      </View>
      <IconButton icon="close" label="No nudges" onPress={() => void answerNudges('no')} />
    </View>
  );
}
