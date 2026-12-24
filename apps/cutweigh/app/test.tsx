import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { figures, shareOf } from '../src/domain/figures.ts';
import { itemKey } from '../src/domain/items.ts';
import { sheetOf } from '../src/domain/sheet.ts';
import { spokenWeight } from '../src/domain/spoken.ts';
import { withUnit, writeMoney, writePercent } from '../src/domain/typed.ts';
import type { Line, Test } from '../src/domain/types.ts';
import { WHY } from '../src/domain/why.ts';
import { closeTicket, reopenTicket } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { shareText } from '../src/services/text.ts';
import { ask, tell } from '../src/ui/ask.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { longDay } from '../src/ui/dates.ts';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { Leader, Remark } from '../src/ui/Leader.tsx';
import { Inset, Page, Pair, Rule } from '../src/ui/Page.tsx';
import { IconButton, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { NudgeQuestion } from '../src/views/NudgeQuestion.tsx';
import { CONFIRM, DO, KIND, SETTINGS, SPOKEN, TICKET } from '../src/words.ts';

function TicketLine({ line, test }: { line: Line; test: Test }) {
  const { unit, money, id } = test;
  const share = writePercent(shareOf(line.grams, test.grams));
  const price =
    line.kind === 'waste'
      ? null
      : line.price === null
        ? TICKET.noPrice
        : `${writeMoney(line.price, money)}${TICKET.each(unit)}`;
  const below = [KIND[line.kind], share, price].filter((t) => t !== null).join(' · ');
  const open = test.status === 'open';
  return (
    <Leader
      icon={KIND_ICON[line.kind]}
      name={line.name.trim()}
      figure={withUnit(line.grams, unit)}
      spoken={`${line.name}, ${spokenWeight(line.grams, unit)}. ${below}`}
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
  const { yield: share, costPerSaleable } = figures(test);
  if (!share.ok) return null;
  const cost = costPerSaleable.ok
    ? writeMoney(costPerSaleable.value, test.money)
    : WHY[costPerSaleable.why];
  const per = TICKET.perSaleable(test.unit);
  const name = test.status === 'open' ? TICKET.soFar : TICKET.yield;
  return (
    <>
      <Leader
        name={name}
        figure={writePercent(share.value)}
        spoken={`${name} ${writePercent(share.value)}`}
      />
      {costPerSaleable.ok ? (
        <Leader name={per} figure={cost} spoken={`${per}: ${cost}`} />
      ) : (
        <Remark icon="info">{cost}</Remark>
      )}
    </>
  );
}

function Ticket({ test }: { test: Test }) {
  const { settings } = useLedger();
  const track = useTrack();
  const { id, unit } = test;
  const { left, over } = figures(test);
  const open = test.status === 'open';
  const go = (pathname: '/weigh' | '/costs' | '/reuse' | '/start') => (): void =>
    router.push({ pathname, params: { id } });
  const close = (): void => {
    const body = over
      ? CONFIRM.closeOver(withUnit(-left, unit))
      : left === 0
        ? CONFIRM.closeEven
        : CONFIRM.closeLeft(withUnit(left, unit), writePercent(shareOf(left, test.grams)));
    ask(CONFIRM.close, body, DO.close, () => {
      if (closeTicket(id)) track('feature_used', { feature: 'test_closed' });
    });
  };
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
          figure={withUnit(test.grams, unit)}
          spoken={`${TICKET.in}: ${spokenWeight(test.grams, unit)}, ${writeMoney(test.cost, test.money)}`}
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
