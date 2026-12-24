import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReviewAtRest } from '@foundry/review-request';
import { daysBetween } from '../src/domain/days.ts';
import { holdings, outNow } from '../src/domain/ledger.ts';
import { count, customers } from '../src/domain/words.ts';
import { review } from '../src/review.ts';
import { getSnapshot, useBook } from '../src/store.ts';
import { Blank } from '../src/ui/Blank.tsx';
import { IconButton, PickOne, PlainButton, StampButton, WriteLine } from '../src/ui/controls.tsx';
import { Perforation, Rule, Sheet } from '../src/ui/Paper.tsx';
import { Mark, Say } from '../src/ui/Say.tsx';
import { Stub } from '../src/ui/Stub.tsx';
import { useMargins, usePalette } from '../src/ui/theme.ts';
import { useToday } from '../src/useToday.ts';

type Filter = 'all' | 'holding' | 'waiting';
/** A short round is read, not searched. */
const SEARCH_FROM = 12;

const NOTHING_IN: Record<Filter, string> = {
  all: 'Nobody on the round',
  holding: 'Nobody holds a crate',
  waiting: 'Nobody is past your limit',
};

const addCustomer = (): void => router.push('/customer-edit');
const openSlip = (id: string): void => router.push({ pathname: '/slip', params: { id } });

export default function Round() {
  const p = usePalette();
  const margins = useMargins();
  const { top, bottom } = useSafeAreaInsets();
  const today = useToday();
  const { book, settings } = useBook();
  const [filter, setFilter] = useState<Filter>('all');
  const [looking, setLooking] = useState(false);
  const [name, setName] = useState('');
  useReviewAtRest(review, () => getSnapshot().status === 'ready');

  const rows = useMemo(
    () =>
      holdings(book).map((row) => {
        const days = row.oldestDay === null ? null : Math.max(0, daysBetween(row.oldestDay, today));
        return { row, days, late: days !== null && days >= settings.overdueDays };
      }),
    [book, today, settings.overdueDays],
  );
  const types = useMemo(
    () => [...book.types].sort((a, b) => a.createdAt - b.createdAt),
    [book.types],
  );
  const total = useMemo(() => outNow(rows.map((r) => r.row)), [rows]);
  const groups = useMemo(
    () => ({
      all: rows,
      holding: rows.filter((r) => r.days !== null),
      waiting: rows.filter((r) => r.late),
    }),
    [rows],
  );
  const wanted = looking ? name.trim().toLowerCase() : '';
  const shown = useMemo(
    () =>
      wanted === ''
        ? groups[filter]
        : groups[filter].filter((r) => r.row.name.toLowerCase().includes(wanted)),
    [groups, filter, wanted],
  );
  const renderRow = useCallback(
    ({ item }: { item: (typeof rows)[number] }) => (
      <Stub row={item.row} types={types} days={item.days} late={item.late} onOpen={openSlip} />
    ),
    [types],
  );

  const started = rows.length > 0;
  return (
    <Sheet>
      <View style={{ ...margins, paddingTop: top + 8, paddingBottom: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Say kind="title" style={{ flex: 1 }}>
            Round
          </Say>
          {rows.length >= SEARCH_FROM ? (
            <IconButton
              icon={looking ? 'close' : 'search'}
              label={looking ? 'Close search' : 'Search customers'}
              onPress={() => {
                setLooking(!looking);
                setName('');
              }}
            />
          ) : null}
          {started ? <IconButton icon="add" label="Add customer" onPress={addCustomer} /> : null}
          <IconButton icon="box" label="Yard" onPress={() => router.push('/yard')} />
          <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
        </View>
        {looking ? (
          <WriteLine
            label="Customer name"
            value={name}
            onChangeText={setName}
            autoFocus
            autoCorrect={false}
          />
        ) : null}
        {started ? (
          <PickOne
            name="Show"
            value={filter}
            onPick={setFilter}
            options={[
              { value: 'all', label: `All ${count(groups.all.length)}` },
              { value: 'holding', label: `Holding ${count(groups.holding.length)}` },
              {
                value: 'waiting',
                label: `Waiting ${count(groups.waiting.length)}`,
                spoken: `Waiting past your limit, ${groups.waiting.length}`,
              },
            ]}
          />
        ) : null}
      </View>
      <Rule />
      <View style={{ flex: 1 }}>
        <FlashList
          data={shown}
          renderItem={renderRow}
          keyExtractor={(r) => r.row.customerId}
          ItemSeparatorComponent={Perforation}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            started ? (
              <Blank
                icon={wanted === '' ? 'done' : 'search'}
                line={wanted === '' ? NOTHING_IN[filter] : 'Nobody by that name'}
                hint={filter === 'all' ? 'Try fewer letters.' : 'Tap All to see the whole round.'}
              />
            ) : (
              <FirstRun hasType={types.length > 0} retiredOnly={book.customers.length > 0} />
            )
          }
        />
      </View>
      {started ? (
        <View
          accessible
          accessibilityLabel={`${total.crates === 1 ? '1 crate' : `${total.crates} crates`} out with ${customers(total.customers)}`}
          style={{ backgroundColor: p.paper }}
        >
          <Perforation />
          <View
            style={{
              ...margins,
              paddingTop: 10,
              paddingBottom: bottom + 10,
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              columnGap: 10,
            }}
          >
            <Mark name="outbound" size={22} tone="out" />
            <Say kind="stencil">{count(total.crates)}</Say>
            <Say kind="head" tone="out">
              Out
            </Say>
            <Say tone="faint">with {customers(total.customers)}</Say>
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

/** Two things are needed before the first stop. The missing one leads. */
function FirstRun({ hasType, retiredOnly }: { hasType: boolean; retiredOnly: boolean }) {
  const addType = (): void => router.push('/type-edit');
  if (retiredOnly) {
    return (
      <Blank
        icon="archive"
        line="Every customer is retired"
        hint="Bring one back under Settings, or add a new door."
      >
        <StampButton label="Add customer" icon="add" onPress={addCustomer} />
        <PlainButton
          label="Open settings"
          icon="settings"
          onPress={() => router.push('/settings')}
        />
      </Blank>
    );
  }
  if (hasType) {
    return (
      <Blank icon="box" line="No customers yet" hint="Add the first door on your round.">
        <StampButton label="Add customer" icon="add" onPress={addCustomer} />
      </Blank>
    );
  }
  return (
    <Blank icon="box" line="An empty book" hint="Name one crate type, then the first customer.">
      <StampButton label="Add crate type" icon="add" onPress={addType} />
      <PlainButton label="Add customer" icon="person" onPress={addCustomer} />
    </Blank>
  );
}
