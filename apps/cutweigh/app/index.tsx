import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useReviewAtRest } from '@foundry/review-request';
import { figures } from '../src/domain/figures.ts';
import { bookOf, type Item } from '../src/domain/items.ts';
import { spokenWeight } from '../src/domain/spoken.ts';
import { withUnit, writePercent } from '../src/domain/typed.ts';
import type { Test } from '../src/domain/types.ts';
import { isCalm, useLedger } from '../src/state/ledger.ts';
import { review } from '../src/state/review.ts';
import { BlockBar, EmptyBar } from '../src/ui/BlockBar.tsx';
import { shortDay } from '../src/ui/dates.ts';
import { Heading, Remark } from '../src/ui/Leader.tsx';
import { useColors, useLargeText, useSideways } from '../src/ui/look.ts';
import { Counter, Inset, Pair } from '../src/ui/Page.tsx';
import { IconButton, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Trend } from '../src/views/Trend.tsx';
import { BOOK, DO, SPOKEN, TICKET } from '../src/words.ts';

const toTest = (id: string): void => router.push({ pathname: '/test', params: { id } });
const toWeigh = (id: string): void => router.push({ pathname: '/weigh', params: { id } });

function OpenTicket({ test }: { test: Test }) {
  const colors = useColors();
  const { left, over } = figures(test);
  const label = over ? TICKET.over : TICKET.left;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${test.item}. ${label}: ${spokenWeight(Math.abs(left), test.unit)}`}
      onPress={() => toTest(test.id)}
      style={({ pressed }) => ({
        paddingVertical: 10,
        gap: 8,
        backgroundColor: pressed ? colors.sheet : undefined,
      })}
    >
      <Inset gap={2}>
        <Say as="title">{test.item}</Say>
      </Inset>
      <BlockBar test={test} height={40} />
      <Inset gap={0}>
        <Say as="line">{withUnit(Math.abs(left), test.unit)}</Say>
        <Say as="small" color="soft">
          {label}
        </Say>
      </Inset>
    </Pressable>
  );
}

function ItemLine({ item: { key, name, closed, sound } }: { item: Item }) {
  const colors = useColors();
  const large = useLargeText();
  const yields = sound.slice(0, 5).flatMap((t) => {
    const y = figures(t).yield;
    return y.ok ? [y.value] : [];
  });
  const [latest] = yields;
  const newest = latest === undefined ? '–' : writePercent(latest);
  const what = latest === undefined ? BOOK.faulty : BOOK.yield;
  const day = shortDay((sound[0] ?? closed[0])?.date ?? '');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${what} ${latest === undefined ? '' : newest}, ${day}. ${BOOK.tests(closed.length)}`}
      onPress={() => router.push({ pathname: '/item', params: { key } })}
      style={({ pressed }) => ({ backgroundColor: pressed ? colors.sheet : undefined })}
    >
      <Inset>
        <View
          style={{
            minHeight: 72,
            paddingVertical: 10,
            flexDirection: large ? 'column' : 'row',
            alignItems: large ? 'flex-start' : 'center',
            gap: large ? 4 : 14,
            borderBottomWidth: 1,
            borderBottomColor: colors.rule,
          }}
        >
          <Trend yields={yields} />
          <View style={{ flex: large ? undefined : 1 }}>
            <Say as="line">{name}</Say>
            <Say as="small" color="soft">
              {`${day} · ${BOOK.tests(closed.length)}`}
            </Say>
          </View>
          <View style={{ alignItems: large ? 'flex-start' : 'flex-end' }}>
            <Say as="line">{newest}</Say>
            <Say as="small" color="soft">
              {what}
            </Say>
          </View>
        </View>
      </Inset>
    </Pressable>
  );
}

function Top({ open, bare }: { open: readonly Test[]; bare: boolean }) {
  const { top } = useSafeAreaInsets();
  const { damaged, settingsLost } = useLedger();
  return (
    <View style={{ paddingTop: top + 4 }}>
      <Inset>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Say as="action" color="soft" style={{ flex: 1 }}>
            {BOOK.title}
          </Say>
          <IconButton
            icon="settings"
            label={SPOKEN.settings}
            onPress={() => router.push('/settings')}
          />
        </View>
        {damaged > 0 ? <Remark icon="warning">{BOOK.damaged(damaged)}</Remark> : null}
        {settingsLost ? <Remark icon="warning">{BOOK.settingsLost}</Remark> : null}
      </Inset>
      {open.length === 0 ? (
        <View style={{ gap: 14, paddingTop: 20, paddingBottom: 8 }}>
          <EmptyBar />
          <Inset>
            <Say as="title" accessibilityRole="header">
              {BOOK.empty}
            </Say>
            {bare ? <Say color="soft">{BOOK.emptyNote}</Say> : null}
          </Inset>
        </View>
      ) : (
        <>
          <Inset>
            <Heading>{BOOK.open}</Heading>
          </Inset>
          {open.map((t) => (
            <OpenTicket key={t.id} test={t} />
          ))}
        </>
      )}
      {bare ? null : (
        <Inset>
          <Heading>{BOOK.items}</Heading>
        </Inset>
      )}
    </View>
  );
}

export default function BookPage() {
  const colors = useColors();
  const sideways = useSideways();
  const { tests } = useLedger();
  const { open, items } = useMemo(() => bookOf(tests), [tests]);
  useReviewAtRest(review, isCalm);
  const [first] = open;
  const start = (): void => router.push('/start');
  return (
    <View
      style={{ flex: 1, flexDirection: sideways ? 'row' : 'column', backgroundColor: colors.paper }}
    >
      <View style={{ flex: 1 }}>
        <FlashList
          data={items}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => <ItemLine item={item} />}
          ListHeaderComponent={<Top open={open} bare={items.length === 0} />}
          ListFooterComponent={<View style={{ height: 28 }} />}
        />
      </View>
      <Counter>
        {first ? (
          <Pair>
            <SlabButton
              make="key"
              label={DO.start}
              icon="add"
              onPress={start}
              style={{ flexGrow: 1 }}
            />
            <SlabButton
              label={DO.weigh}
              spoken={`${DO.weigh}: ${first.item}`}
              icon="scale"
              onPress={() => toWeigh(first.id)}
              style={{ flexGrow: 2 }}
            />
          </Pair>
        ) : (
          <SlabButton label={DO.start} icon="add" onPress={start} />
        )}
      </Counter>
    </View>
  );
}
