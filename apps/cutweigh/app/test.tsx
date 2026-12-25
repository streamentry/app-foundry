import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { IconName } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { figures, shareOf } from '../src/domain/figures.ts';
import { itemKey } from '../src/domain/items.ts';
import { sheetOf } from '../src/domain/sheet.ts';
import { spokenWeight } from '../src/domain/spoken.ts';
import { withUnit, writeMoney, writePercent } from '../src/domain/typed.ts';
import type { Line, Test } from '../src/domain/types.ts';
import { WHY } from '../src/domain/why.ts';
import { reopenTicket } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { shareText } from '../src/services/text.ts';
import { tell } from '../src/ui/ask.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { longDay } from '../src/ui/dates.ts';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { Leader, Remark } from '../src/ui/Leader.tsx';
import { Inset, Page, Pair, Rule } from '../src/ui/Page.tsx';
import { IconButton, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { NudgeQuestion } from '../src/views/NudgeQuestion.tsx';
import { useCloseTicket } from '../src/views/useCloseTicket.ts';
import { DO, KIND, SETTINGS, SPOKEN, TICKET } from '../src/words.ts';

function TicketLine({ line, test }: { line: Line; test: Test }) {
  const { unit, money, id } = test;
  const share = writePercent(shareOf(line.weight, test.weight));
  const price =
    line.kind === 'waste'
      ? null
      : line.price === null
        ? TICKET.noPrice
        : writeMoney(line.price, money);
  const join = (end: string | null): string =>
    [KIND[line.kind], share, end].filter((t) => t !== null).join(' · ');
  const below = join(price && line.price !== null ? `${price}${TICKET.each(unit)}` : price);
  const aloud = join(price && line.price !== null ? `${price} ${SPOKEN.per[unit]}` : price);
  const open = test.status === 'open';
  return (
    <Leader
      icon={KIND_ICON[line.kind]}
      name={line.name.trim()}
      figure={withUnit(line.weight, unit)}
      spoken={`${line.name}, ${spokenWeight(line.weight, unit)}. ${aloud}`}
      below={
        <Say as="small" color="soft">
          {below}
        </Say>
      }
      onPress={
        open ? () => router.push({ pathname: '/weigh', params: { id, line: line.id } }) : undefined
      }
    />
  );
}

/** The last line of the ticket. It is always there, and it is the largest. */
function Balance({ test }: { test: Test }) {
  const { left, over, loss } = figures(test);
  const even = left === 0;
  const title = over
    ? TICKET.over
    : loss !== null
      ? TICKET.loss
      : even
        ? TICKET.balanced
        : TICKET.left;
  const note = over ? TICKET.overNote : loss !== null && !even ? TICKET.lossNote : null;
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${title}: ${spokenWeight(Math.abs(left), test.unit)}. ${note ?? ''}`}
      style={{ paddingVertical: 8 }}
    >
      <Remark
        icon={over ? 'warning' : even ? 'done' : loss === null ? 'scale' : 'void'}
        title={title}
      >
        {note}
      </Remark>
      <Say as="balance">{withUnit(Math.abs(left), test.unit)}</Say>
    </View>
  );
}

function Outcome({ test }: { test: Test }) {
  const { yield: cuts, used, costPerCut } = figures(test);
  if (!cuts.ok || !used.ok) return null;
  const share = (icon: IconName, name: string, tenths: number) => (
    <Leader
      icon={icon}
      name={name}
      figure={writePercent(tenths)}
      spoken={`${name}: ${writePercent(tenths)}`}
    />
  );
  const per = TICKET.perCut(test.unit);
  return (
    <>
      {share('cut', test.status === 'open' ? TICKET.soFar : TICKET.yield, cuts.value)}
      {used.value === cuts.value ? null : share('byproduct', TICKET.used, used.value)}
      {costPerCut.ok ? (
        <Leader
          icon="money"
          name={per}
          figure={writeMoney(costPerCut.value, test.money)}
          spoken={`${per}: ${writeMoney(costPerCut.value, test.money)}. ${TICKET.perCutNote}`}
          below={
            <Say as="small" color="soft">
              {TICKET.perCutNote}
            </Say>
          }
        />
      ) : (
        <Remark icon="info">{WHY[costPerCut.why]}</Remark>
      )}
    </>
  );
}

function Ticket({ test }: { test: Test }) {
  const { settings } = useLedger();
  const track = useTrack();
  const { id, unit } = test;
  const { left } = figures(test);
  const open = test.status === 'open';
  const go = (pathname: '/weigh' | '/costs' | '/reuse' | '/start') => (): void =>
    router.push({ pathname, params: { id } });
  const close = useCloseTicket(test);
  const share = async (): Promise<void> => {
    if (await shareText(sheetOf(test, settings.method)))
      track('feature_used', { feature: 'sheet' });
    else tell(SETTINGS.noShare);
  };
  const closeFirst = open && left <= 0;
  const weigh = (
    <SlabButton
      key="weigh"
      make={closeFirst ? 'key' : 'main'}
      label={DO.weigh}
      icon="scale"
      onPress={go('/weigh')}
      style={{ flexGrow: closeFirst ? 1 : 2 }}
    />
  );
  const shut = (
    <SlabButton
      key="close"
      make={closeFirst ? 'main' : 'key'}
      label={DO.close}
      icon="check"
      onPress={close}
      disabled={test.lines.length === 0}
      style={{ flexGrow: closeFirst ? 2 : 1 }}
    />
  );
  return (
    <Page
      fixed={<BlockBar test={test} />}
      counter={
        <Pair>
          {open ? (
            closeFirst ? (
              [weigh, shut]
            ) : (
              [shut, weigh]
            )
          ) : (
            <>
              <SlabButton
                make="key"
                label={DO.reuse}
                icon="again"
                onPress={go('/reuse')}
                style={{ flexGrow: 1 }}
              />
              <SlabButton
                label={DO.costs}
                icon="money"
                onPress={go('/costs')}
                style={{ flexGrow: 2 }}
              />
            </>
          )}
        </Pair>
      }
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              {open ? <IconButton icon="money" label={DO.costs} onPress={go('/costs')} /> : null}
              <IconButton icon="share" label={DO.sheet} onPress={() => void share()} />
              <IconButton icon="edit" label={SPOKEN.edit} onPress={go('/start')} />
            </View>
          ),
        }}
      />
      <Inset top={14} gap={0}>
        <Say as="title" accessibilityRole="header">
          {test.item}
        </Say>
        <Say color="soft">
          {[test.supplier, longDay(test.date)].filter((t) => t.trim() !== '').join(' · ')}
        </Say>
        <Leader
          icon="inbound"
          name={TICKET.in}
          figure={withUnit(test.weight, unit)}
          spoken={`${TICKET.in}: ${spokenWeight(test.weight, unit)}, ${writeMoney(test.cost, test.money)}`}
          below={
            <Say as="small" color="soft">
              {writeMoney(test.cost, test.money)}
            </Say>
          }
        />
        <Rule heavy />
        {test.lines.length === 0 ? <Remark icon="scale">{TICKET.empty}</Remark> : null}
        {test.lines.map((line) => (
          <TicketLine key={line.id} line={line} test={test} />
        ))}
        <Rule heavy />
        <Balance test={test} />
        <Rule />
        <Outcome test={test} />
        {test.note.trim() === '' ? null : <Remark icon="note">{test.note.trim()}</Remark>}
      </Inset>
      {open ? null : (
        <>
          <NudgeQuestion />
          <Inset top={24}>
            <Pair>
              <SlabButton
                make="plain"
                label={DO.history}
                icon="chart"
                onPress={() =>
                  router.push({ pathname: '/item', params: { key: itemKey(test.item) } })
                }
              />
              <SlabButton
                make="plain"
                label={DO.reopen}
                icon="undo"
                onPress={() => reopenTicket(id)}
              />
            </Pair>
          </Inset>
        </>
      )}
    </Page>
  );
}

export default function TicketPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const test = useLedger().tests.find((t) => t.id === id);
  return test ? <Ticket test={test} /> : <Gone />;
}
