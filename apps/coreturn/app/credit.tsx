import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { Icon } from '@foundry/icons';
import { act } from '../src/keep/act.ts';
import { useBoard } from '../src/keep/store.ts';
import { bareMoney, readMoney, sayMoney, type Coin } from '../src/logic/money.ts';
import { credit, dayFor, type Core } from '../src/logic/shop.ts';
import { MONEY_WORDS } from '../src/logic/words.ts';
import { DayEntry, Entry } from '../src/ui/Entry.tsx';
import { useLeaving } from '../src/ui/leave.ts';
import { CoreTag } from '../src/ui/CoreTag.tsx';
import { Page, Part } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { usePaint, useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Gone } from '../src/views/Gone.tsx';

export default function CreditPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop } = useBoard();
  const core = shop.cores.find((c) => c.id === id);
  return core === undefined ? <Gone /> : <CreditForm core={core} />;
}

/** The owner has seen the money. The sum starts as the full charge, because that is what should have come. */
function CreditForm({ core }: { core: Core }) {
  const { shop, prefs } = useBoard();
  const track = useTrack();
  const today = useToday();
  const usual = dayFor(core, today);
  const full = bareMoney(core.charge, prefs.coin.places);
  const [typed, setTyped] = useState(full);
  const [day, setDay] = useState<string | null>(null);
  const saveAndLeave = useLeaving(typed !== full || day !== null);
  const sum = readMoney(typed, prefs.coin.places);

  const save = (): boolean => {
    if (!sum.ok && sum.why !== 'zero') {
      Alert.alert('Credit', MONEY_WORDS[sum.why]);
      return false;
    }
    const amount = sum.ok ? sum.minor : 0;
    if (!act((now) => credit(now, core.id, amount, day ?? usual, today), 'task')) return false;
    track('feature_used', { feature: 'credit_seen' });
    return true;
  };
  return (
    <Page
      foot={
        <PushButton
          label="Save credit"
          icon="check"
          look="hazard"
          wide
          onPress={() => saveAndLeave(save)}
        />
      }
    >
      <CoreTag
        core={core}
        supplier={shop.suppliers.find((s) => s.id === core.supplierId)?.name ?? ''}
        today={today}
        prefs={prefs}
      />
      <Part head="What came back">
        <Entry
          label="Credit for this core"
          icon="money"
          sum={prefs.coin.symbol}
          value={typed}
          onChange={setTyped}
          keyboardType={prefs.coin.places === 0 ? 'number-pad' : 'decimal-pad'}
          maxLength={14}
        />
        {sum.ok ? <Verdict charge={core.charge} amount={sum.minor} coin={prefs.coin} /> : null}
        <DayEntry
          label="Seen on"
          day={day ?? usual}
          today={today}
          earliest={core.returned ?? undefined}
          latest={usual}
          onPick={setDay}
        />
      </Part>
    </Page>
  );
}

function Verdict({ charge, amount, coin }: { charge: number; amount: number; coin: Coin }) {
  const paint = usePaint();
  const rest = charge - amount;
  const [icon, tone, words] =
    rest === 0
      ? (['done', 'good', 'The full charge'] as const)
      : rest > 0
        ? (['warning', 'soon', `${sayMoney(rest, coin)} short of the charge`] as const)
        : (['warning', 'late', 'More than the charge'] as const);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Icon name={icon} size={20} color={paint[tone]} />
      <Txt kind="strong" tone={tone} style={{ flex: 1 }}>
        {words}
      </Txt>
    </View>
  );
}
