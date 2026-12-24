import type { ReactNode } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  byValue,
  byWeight,
  MOST_MARGIN,
  neededMove,
  neededPrices,
  type ByValue,
  type ByWeight,
} from '../src/domain/costs.ts';
import { figures, merged } from '../src/domain/figures.ts';
import { withUnit, writeMoney, writePercent } from '../src/domain/typed.ts';
import type { Line, Said, Test } from '../src/domain/types.ts';
import { WHY } from '../src/domain/why.ts';
import { changeSettings } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { Heading, Leader, Remark } from '../src/ui/Leader.tsx';
import { Inset, Page, Rule } from '../src/ui/Page.tsx';
import { Dial, Either, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { COSTS, DO, SPOKEN, TICKET } from '../src/words.ts';

const METHODS = [
  { value: 'weight', label: COSTS.method.weight, icon: 'scale' },
  { value: 'value', label: COSTS.method.value, icon: 'money' },
] as const;
const STEP = 50;

/** One big figure and what it is. */
function Headline({ figure, label }: { figure: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${figure}`} style={{ paddingTop: 10 }}>
      <Say as="balance">{figure}</Say>
      <Say color="soft">{label}</Say>
    </View>
  );
}

function CostLine({
  test,
  line,
  under,
  below,
}: {
  test: Test;
  line: Line;
  under: boolean;
  below: string;
}) {
  const amount = line.price === null ? TICKET.noPrice : writeMoney(line.price, test.money);
  const price = line.price === null ? amount : `${amount}${TICKET.each(test.unit)}`;
  const aloud = line.price === null ? amount : `${amount} ${SPOKEN.per[test.unit]}`;
  const state = under ? `${COSTS.under}. ` : '';
  return (
    <Leader
      icon={KIND_ICON[line.kind]}
      name={line.name.trim()}
      figure={price}
      spoken={`${line.name}: ${aloud}. ${state}${below.replaceAll(TICKET.each(test.unit), ` ${SPOKEN.per[test.unit]}`)}`}
      onPress={() => router.push({ pathname: '/price', params: { id: test.id, line: line.id } })}
      below={
        <>
          {under ? <Remark under icon="warning" title={COSTS.under} /> : null}
          <Say as="small" color="soft">
            {below}
          </Say>
        </>
      }
    />
  );
}

function WeightView({ test, value }: { test: Test; value: ByWeight }) {
  const { unit, money } = test;
  return (
    <>
      <Headline figure={writeMoney(value.perUnit, money)} label={COSTS.perCut(unit)} />
      <Rule heavy />
      {value.cuts.map(({ line, margin, under }) => (
        <CostLine
          key={line.id}
          test={test}
          line={line}
          under={under}
          below={
            margin === null
              ? COSTS.noPrice
              : `${COSTS.marginOf} ${writePercent(margin)} · ${withUnit(line.weight, unit)}`
          }
        />
      ))}
      {merged(test)
        .lines.filter((l) => l.kind === 'byproduct')
        .map((line) => (
          <CostLine
            key={line.id}
            test={test}
            line={line}
            under={false}
            below={`${COSTS.credit} · ${withUnit(line.weight, unit)}`}
          />
        ))}
    </>
  );
}

function ValueView({ test, value }: { test: Test; value: ByValue }) {
  const { unit, money } = test;
  return (
    <>
      <Headline figure={writePercent(value.margin)} label={COSTS.margin} />
      {value.margin < 0 ? <Remark under icon="warning" title={COSTS.loses} /> : null}
      <Rule heavy />
      {value.parts.map(({ line, breakEven }) => (
        <CostLine
          key={line.id}
          test={test}
          line={line}
          under={false}
          below={`${COSTS.breakEven} ${writeMoney(breakEven, money)}${TICKET.each(unit)} · ${withUnit(line.weight, unit)}`}
        />
      ))}
    </>
  );
}

/** What the wanted margin asks of the prices. */
function Target({ test }: { test: Test }) {
  const { method, target } = useLedger().settings;
  const say = (label: string, figure: string, aloud = figure) => (
    <Leader icon="money" name={label} figure={figure} spoken={`${label} ${aloud}`} />
  );
  const answer = (): ReactNode => {
    if (method === 'weight') {
      const needed = neededPrices(test, target);
      if (!needed.ok) return <Remark icon="info">{WHY[needed.why]}</Remark>;
      const price = writeMoney(needed.value[0]?.price ?? 0, test.money);
      return say(
        COSTS.needs,
        `${price}${TICKET.each(test.unit)}`,
        `${price} ${SPOKEN.per[test.unit]}`,
      );
    }
    const move = neededMove(test, target);
    if (!move.ok) return <Remark icon="info">{WHY[move.why]}</Remark>;
    if (move.value === 0) return <Remark icon="done">{COSTS.stay}</Remark>;
    return say(move.value > 0 ? COSTS.up : COSTS.down, writePercent(Math.abs(move.value)));
  };
  const to = (next: number) => (): void => {
    changeSettings({ target: next });
  };
  return (
    <>
      <Heading>{COSTS.target}</Heading>
      <Dial
        label={COSTS.target}
        value={writePercent(target)}
        less={target > 0 ? to(Math.max(0, target - STEP)) : null}
        more={target < MOST_MARGIN ? to(Math.min(MOST_MARGIN, target + STEP)) : null}
      />
      {answer()}
    </>
  );
}

function Costs({ test }: { test: Test }) {
  const { method } = useLedger().settings;
  const { left } = figures(test);
  const show = <T,>(result: Said<T>, view: (value: T) => ReactNode): ReactNode =>
    result.ok ? (
      <>
        {view(result.value)}
        <Rule heavy />
        <Target test={test} />
      </>
    ) : (
      <Remark icon="info" title={WHY[result.why]} />
    );
  const sold = test.lines.some((l) => l.kind !== 'waste');
  return (
    <Page
      fixed={<BlockBar test={test} height={28} />}
      counter={
        <SlabButton
          label={DO.prices}
          icon="tag"
          disabled={!sold}
          onPress={() => router.push({ pathname: '/price', params: { id: test.id } })}
        />
      }
    >
      <Inset top={12} gap={8}>
        <Say as="title" accessibilityRole="header">
          {test.item}
        </Say>
        <Either
          label={COSTS.title}
          options={METHODS}
          value={method}
          onChange={(next) => changeSettings({ method: next })}
        />
        <Say as="small" color="soft">
          {COSTS.methodNote[method]}
        </Say>
        {test.status === 'closed' ? null : (
          <Remark icon="scale">
            {left > 0 ? COSTS.open(withUnit(left, test.unit)) : COSTS.open0}
          </Remark>
        )}
        {method === 'weight'
          ? show(byWeight(test), (value) => <WeightView test={test} value={value} />)
          : show(byValue(test), (value) => <ValueView test={test} value={value} />)}
      </Inset>
    </Page>
  );
}

export default function CostsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const test = useLedger().tests.find((t) => t.id === id);
  return test ? <Costs test={test} /> : <Gone />;
}
