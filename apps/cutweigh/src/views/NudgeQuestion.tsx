import { useState } from 'react';
import { Linking } from 'react-native';
import { useLedger } from '../state/ledger.ts';
import { accept, decline } from '../services/nudger.ts';
import { Remark } from '../ui/Leader.tsx';
import { Inset, Pair, Rule } from '../ui/Page.tsx';
import { SlabButton } from '../ui/press.tsx';
import { Say } from '../ui/Say.tsx';
import { DO, TICKET } from '../words.ts';

/** Asked once, on a closed ticket: here somebody has just seen what the sums are good for. */
export function NudgeQuestion() {
  const { memory } = useLedger();
  const [refused, setRefused] = useState(false);
  // The owner said yes and the phone said no. That is said here, where the answer was given.
  if (refused)
    return (
      <Inset top={28} gap={10}>
        <Rule heavy />
        <Remark icon="warning">{TICKET.refused}</Remark>
        <SlabButton
          make="plain"
          label={DO.phone}
          icon="settings"
          onPress={() => void Linking.openSettings()}
        />
      </Inset>
    );
  if (memory.answer !== null) return null;
  return (
    <Inset top={28} gap={10}>
      <Rule heavy />
      <Say as="action">{TICKET.ask}</Say>
      <Say as="small" color="soft">
        {TICKET.askNote}
      </Say>
      <Pair>
        <SlabButton
          make="plain"
          label={DO.accept}
          icon="bell"
          onPress={() => void accept().then((yes) => setRefused(!yes))}
        />
        <SlabButton make="plain" label={DO.decline} icon="close" onPress={decline} />
      </Pair>
    </Inset>
  );
}
