import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/keep/act.ts';
import { useBoard } from '../src/keep/store.ts';
import { sumOf } from '../src/logic/board.ts';
import { sayMoney } from '../src/logic/money.ts';
import { dayFor, handOver, LONGEST, type Core } from '../src/logic/shop.ts';
import { CoreTag } from '../src/ui/CoreTag.tsx';
import { DayEntry, Entry } from '../src/ui/Entry.tsx';
import { useLeaving } from '../src/ui/leave.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { useToday } from '../src/ui/style.ts';
import { Gone } from '../src/views/Gone.tsx';

/** At the counter: these cores leave the van on this day. The money stays out until a credit is entered. */
export default function HandOverPage() {
  const { ids = '' } = useLocalSearchParams<{ ids: string }>();
  const { shop, prefs } = useBoard();
  const track = useTrack();
  const today = useToday();
  const [day, setDay] = useState<string | null>(null);
  const [reference, setReference] = useState('');
  const saveAndLeave = useLeaving(reference !== '' || day !== null);
  const cores = ids
    .split(',')
    .map((id) => shop.cores.find((c) => c.id === id))
    .filter((core): core is Core => core !== undefined);
  if (cores.length === 0) return <Gone />;

  const latestPurchase = cores.map((c) => c.bought).reduce((a, b) => (a > b ? a : b));
  // Today, or a day more after a flight west across midnight.
  const usual = cores.map((c) => dayFor(c, today)).reduce((a, b) => (a > b ? a : b));
  const save = (): boolean => {
    const list = cores.map((c) => c.id);
    if (!act((now) => handOver(now, list, day ?? usual, reference, today), 'task')) return false;
    track('feature_used', { feature: 'handed_over' });
    return true;
  };
  return (
    <Page
      foot={
        <PushButton
          label="Handed over"
          icon="storefront"
          look="hazard"
          wide
          spoken={`Save: handed over, ${sayMoney(sumOf(cores), prefs.coin)} to be credited`}
          onPress={() => saveAndLeave(save)}
        />
      }
    >
      {cores.map((core) => (
        <CoreTag
          key={core.id}
          core={core}
          supplier={shop.suppliers.find((s) => s.id === core.supplierId)?.name ?? ''}
          today={today}
          prefs={prefs}
        />
      ))}
      <Part
        head={`${sayMoney(sumOf(cores), prefs.coin)} to be credited`}
        hint="Stays on the board until you have seen the money."
      >
        <DayEntry
          label="Handed over on"
          day={day ?? usual}
          today={today}
          earliest={latestPurchase}
          latest={usual}
          onPick={setDay}
        />
        <Entry
          label="Credit slip or reference, if you got one"
          icon="receipt"
          value={reference}
          onChange={setReference}
          maxLength={LONGEST.reference}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </Part>
    </Page>
  );
}
