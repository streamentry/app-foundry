import { useLedger } from '../state/ledger.ts';
import { accept, decline } from '../services/nudger.ts';
import { Inset, Pair, Rule } from '../ui/Page.tsx';
import { SlabButton } from '../ui/press.tsx';
import { Say } from '../ui/Say.tsx';
import { DO, TICKET } from '../words.ts';

/** Asked once, on a closed ticket: here somebody has just seen what the sums are good for. */
export function NudgeQuestion() {
  const { memory } = useLedger();
  if (memory.answer !== null) return null;
  return (
    <Inset top={28} gap={10}>
      <Rule heavy />
      <Say as="action">{TICKET.ask}</Say>
      <Say as="small" color="soft">
        {TICKET.askNote}
      </Say>
      <Pair>
        <SlabButton make="plain" label={DO.accept} icon="bell" onPress={() => void accept()} />
        <SlabButton make="plain" label={DO.decline} icon="close" onPress={decline} />
      </Pair>
    </Inset>
  );
}
