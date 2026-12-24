import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { readSum, saySum, sumText, type Sum } from '../src/core/coin.ts';
import { settle, stageOf, type Hire } from '../src/core/hire.ts';
import { FAULT_WORDS, SUM_WORDS } from '../src/core/words.ts';
import { ChipRow, MainButton, PickChip } from '../src/pieces/Buttons.tsx';
import { Field } from '../src/pieces/Field.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useLatch } from '../src/pieces/leave.ts';
import { Page, Part } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function SettlePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hire = useShelf().hires.find((h) => h.id === id);
  const [begun] = useState(hire);
  // The last look at it, while the page closes after saving.
  const shown = hire !== undefined && stageOf(hire) === 'deposit' ? hire : hire && begun;
  if (shown?.deposit == null || shown.settled !== null) return <Gone />;
  return <Settle hire={shown} deposit={shown.deposit} />;
}

/** What became of the deposit. Only the user knows; nothing is paid or asked for here. */
function Settle({ hire, deposit }: { hire: Hire; deposit: Sum }) {
  const track = useTrack();
  const once = useLatch();
  const [kind, setKind] = useState<'refunded' | 'kept'>('refunded');
  const [sum, setSum] = useState(sumText(deposit));
  const [wrong, setWrong] = useState<string | null>(null);
  const read = readSum(sum, deposit.places);
  const short = kind === 'refunded' && read.ok ? deposit.minor - read.minor : 0;
  const save = (): void => {
    const now = Date.now();
    if (kind === 'refunded') {
      if (!read.ok) return setWrong(SUM_WORDS[read.why]);
      if (read.minor > deposit.minor) return setWrong(FAULT_WORDS['sum-high']);
      if (read.minor === 0) return setWrong(FAULT_WORDS['sum-zero']);
    }
    const settled =
      kind === 'kept' ? { kind, at: now } : { kind, minor: read.ok ? read.minor : 0, at: now };
    if (!once(() => work(hire.id, (h) => settle(h, settled)))) return;
    track('feature_used', { feature: 'deposit_settled' });
    router.back();
  };
  return (
    <Page foot={<MainButton label="Save" icon="save" onPress={save} />}>
      <Stack.Screen options={{ title: 'Deposit' }} />
      <Part title={saySum(deposit)} note={`Paid to ${hire.firm} for ${hire.thing}`}>
        <ChipRow label="What happened to it">
          <PickChip
            label="Refunded"
            icon="inbound"
            picked={kind === 'refunded'}
            onPress={() => setKind('refunded')}
          />
          <PickChip
            label="Kept"
            icon="close"
            picked={kind === 'kept'}
            onPress={() => setKind('kept')}
          />
        </ChipRow>
        {kind === 'kept' ? null : (
          <Field
            label="Sum that came back"
            icon="money"
            value={sum}
            keyboardType="decimal-pad"
            maxLength={20}
            onChange={(next) => {
              setWrong(null);
              setSum(next);
            }}
          />
        )}
        {short > 0 ? (
          <Say tone="dim">{`${saySum({ ...deposit, minor: short })} less than you paid`}</Say>
        ) : null}
        {wrong === null ? null : (
          <Say tone="alert" accessibilityRole="alert">
            {wrong}
          </Say>
        )}
      </Part>
    </Page>
  );
}
