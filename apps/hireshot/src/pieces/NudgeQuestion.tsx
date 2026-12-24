import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useTrack } from '@foundry/telemetry';
import type { Hire } from '../core/hire.ts';
import { answerNudges } from '../device/bell.ts';
import { openPhoneSettings } from '../links.ts';
import { isDemo, useShelf } from '../shelf/store.ts';
import { ChipRow, PickChip } from './Buttons.tsx';
import { useEdges, useTint } from './look.ts';
import { Say } from './Say.tsx';

/** After a yes in the app that the phone turned into a no. */
export const sayRefused = (): void =>
  Alert.alert('Nudges are off', 'This phone does not let Hireshot send them.', [
    { text: 'Leave off', style: 'cancel' },
    { text: 'Phone settings', onPress: openPhoneSettings },
  ]);

/** Asked once, on the page of the first hire whose walk-round is finished. */
export function NudgeQuestion({ hire }: { hire: Hire }) {
  const tint = useTint();
  const edges = useEdges();
  const track = useTrack();
  const { memory } = useShelf();
  const [busy, setBusy] = useState(false);
  if (isDemo || memory.answer !== null || hire.outDoneAt === null) return null;
  const answer = (yes: boolean): void => {
    if (busy) return;
    setBusy(true);
    void answerNudges(yes ? 'yes' : 'no').then((granted) => {
      setBusy(false);
      track('feature_used', { feature: granted ? 'nudges_on' : 'nudges_off' });
      if (yes && !granted) sayRefused();
    });
  };
  return (
    <View style={{ ...edges, gap: 10, paddingVertical: 16, backgroundColor: tint.sheet }}>
      <Say kind="strong">A word the day before it goes back?</Say>
      <Say kind="small" tone="dim">
        Also about an open deposit. Never more than one a day.
      </Say>
      <ChipRow>
        <PickChip
          label="Yes"
          icon="bell"
          role="button"
          picked={false}
          onPress={() => answer(true)}
        />
        <PickChip
          label="No"
          icon="close"
          role="button"
          picked={false}
          onPress={() => answer(false)}
        />
      </ChipRow>
    </View>
  );
}
