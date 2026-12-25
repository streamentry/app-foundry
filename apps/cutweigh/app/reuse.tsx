import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { byValue, byWeight } from '../src/domain/costs.ts';
import type { Outcome } from '../src/domain/latch.ts';
import { reuse, type Expected } from '../src/domain/reuse.ts';
import { spokenWeight } from '../src/domain/spoken.ts';
import { readMoney, readWeight, withUnit, writeMoney } from '../src/domain/typed.ts';
import type { Line, Test } from '../src/domain/types.ts';
import { WHY } from '../src/domain/why.ts';
import { newId, startTest, today } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { useStay } from '../src/ui/ask.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { longDay } from '../src/ui/dates.ts';
import { Entry } from '../src/ui/Entry.tsx';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { Heading, Leader, Remark } from '../src/ui/Leader.tsx';
import { Inset, Page, Rule } from '../src/ui/Page.tsx';
import { SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { useLatch } from '../src/ui/useLatch.ts';
import { Gone } from '../src/views/Gone.tsx';
import { COSTS, DO, REUSE, SPOKEN, START, TICKET } from '../src/words.ts';

/** Expected weights, and what each cut has to fetch to pay for the new delivery. */
function Expectation({ expected: { test, loss } }: { expected: Expected }) {
  const { method } = useLedger().settings;
  const { unit, money } = test;
  const evenly = byWeight(test);
  const value = byValue(test);
  const said = method === 'weight' ? evenly : value;
  const evenOf = (line: Line): string | null => {
    const minor =
      method === 'weight'
        ? evenly.ok && line.kind === 'cut'
          ? evenly.value.perUnit
          : null
        : value.ok
          ? (value.value.parts.find((p) => p.line.id === line.id)?.breakEven ?? null)
          : null;
    return minor === null ? null : `${COSTS.breakEven} ${writeMoney(minor, money)}`;
  };
  return (
    <>
      <Heading>{REUSE.expect}</Heading>
      <Say as="small" color="soft">
        {COSTS.method[method]}
      </Say>
      {said.ok ? null : <Remark icon="info">{WHY[said.why]}</Remark>}
      {test.lines.map((line) => {
        const even = evenOf(line);
        return (
          <Leader
            key={line.id}
            icon={KIND_ICON[line.kind]}
            name={line.name.trim()}
            figure={withUnit(line.weight, unit)}
            spoken={`${line.name}: ${spokenWeight(line.weight, unit)}. ${even === null ? '' : `${even} ${SPOKEN.per[unit]}`}`}
            below={
              even ? (
                <Say as="small" color="soft">
                  {`${even}${TICKET.each(unit)}`}
                </Say>
              ) : undefined
            }
          />
        );
      })}
      <Rule heavy />
      <Leader
        icon="void"
        name={REUSE.loss}
        figure={withUnit(loss, unit)}
        spoken={`${REUSE.loss}: ${spokenWeight(loss, unit)}`}
      />
    </>
  );
}

function NewDelivery({ old }: { old: Test }) {
  const track = useTrack();
  const [id] = useState(newId);
  const [typedWeight, setTypedWeight] = useState('');
  const [cost, setCost] = useState('');
  const letGo = useStay(typedWeight !== '' || cost !== '');
  const { unit, money } = old;
  const weight = readWeight(typedWeight, unit);
  const amount = readMoney(cost, money);
  const ready = typeof weight === 'number' && typeof amount === 'number';
  // Shown before anything is typed too, because an open or overweight test can never be reused.
  const possible = reuse(old, old.weight, old.cost);
  const expected = ready ? reuse(old, weight, amount) : null;
  const once = useLatch();
  const begin = (): Outcome => {
    if (!ready || !possible.ok) return 'refused';
    const day = today();
    const next: Test = {
      id,
      item: old.item,
      supplier: old.supplier,
      date: day,
      weight,
      cost: amount,
      unit,
      money,
      status: 'open',
      closedOn: null,
      touchedOn: day,
      note: '',
      lines: [],
      createdAt: Date.now(),
    };
    if (!startTest(next)) return 'refused';
    track('feature_used', { feature: 'test_reused' });
    letGo();
    router.replace({ pathname: '/weigh', params: { id } });
    return 'left';
  };
  return (
    <Page
      fixed={<BlockBar test={old} height={28} />}
      counter={
        <SlabButton
          label={DO.begin}
          icon="scale"
          disabled={!ready || !possible.ok}
          onPress={() => once(begin)}
        />
      }
    >
      <Inset top={12} gap={14}>
        <Say as="title" accessibilityRole="header">
          {old.item}
        </Say>
        <Say color="soft">{REUSE.from(longDay(old.date))}</Say>
        {possible.ok ? null : <Remark icon="warning">{WHY[possible.why]}</Remark>}
        <Entry
          figures
          autoFocus
          icon="scale"
          label={REUSE.weight}
          after={unit}
          value={typedWeight}
          onChangeText={setTypedWeight}
          wrong={weight === undefined ? START.badWeight(unit) : null}
        />
        <Entry
          figures
          icon="money"
          label={REUSE.cost}
          after={money.symbol}
          value={cost}
          onChangeText={setCost}
          wrong={amount === undefined ? START.badCost : null}
        />
      </Inset>
      <Inset gap={2}>
        {expected?.ok ? <Expectation expected={expected.value} /> : null}
        {ready || !possible.ok ? null : <Remark icon="info">{REUSE.wait}</Remark>}
      </Inset>
    </Page>
  );
}

export default function ReusePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const old = useLedger().tests.find((t) => t.id === id);
  return old ? <NewDelivery old={old} /> : <Gone />;
}
