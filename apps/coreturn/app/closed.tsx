import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Icon, type IconName } from '@foundry/icons';
import { useBoard } from '../src/keep/store.ts';
import { closedIn, closedYears, type Closed } from '../src/logic/board.ts';
import { sayDay } from '../src/logic/day.ts';
import { sayMoney, type Coin } from '../src/logic/money.ts';
import type { Core } from '../src/logic/shop.ts';
import { LOST_WORDS, sayCores } from '../src/logic/words.ts';
import { Part } from '../src/ui/Page.tsx';
import { PickRow, RowButton } from '../src/ui/Press.tsx';
import { usePaint, useSides, useToday } from '../src/ui/style.ts';
import type { Paint } from '../src/ui/paint.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Empty } from '../src/views/Empty.tsx';

const EVERY = 'every';

export default function ClosedPage() {
  const { shop, prefs } = useBoard();
  const paint = usePaint();
  const sides = useSides();
  const { bottom } = useSafeAreaInsets();
  const today = useToday();
  const years = closedYears(shop);
  const [picked, setPicked] = useState<string | null>(null);
  const year = picked ?? years[0] ?? EVERY;
  const closed = closedIn(shop, year === EVERY ? null : year);
  const names = new Map(shop.suppliers.map((s) => [s.id, s.name]));

  const line = (core: Core): { icon: IconName; detail: string } => {
    const { end } = core;
    const where = names.get(core.supplierId) ?? '';
    const day = end === null ? '' : sayDay(end.day, today);
    if (end?.kind === 'lost')
      return { icon: 'void', detail: `${where}, ${LOST_WORDS[end.why].toLowerCase()}, ${day}` };
    const short = core.charge - (end?.amount ?? 0);
    const missing = short > 0 ? `, ${sayMoney(short, prefs.coin)} short` : '';
    return { icon: 'done', detail: `${where}, credited ${day}${missing}` };
  };
  return (
    <FlashList
      data={closed.cores}
      style={{ backgroundColor: paint.floor }}
      contentContainerStyle={{ paddingBottom: bottom + 24 }}
      keyExtractor={(core) => core.id}
      extraData={[prefs, today]}
      ListHeaderComponent={
        years.length === 0 ? null : (
          <View style={[sides, { paddingTop: 18, paddingBottom: 10, gap: 22 }]}>
            <PickRow
              label="Year in which the core was closed"
              options={[
                ...years.map((y) => ({ value: y, label: y })),
                { value: EVERY, label: 'All years' },
              ]}
              chosen={year}
              onPick={setPicked}
            />
            <Totals closed={closed} coin={prefs.coin} />
          </View>
        )
      }
      ListEmptyComponent={
        <View style={[sides, { paddingTop: 18 }]}>
          <Empty
            icon="archive"
            line="Nothing closed yet"
            hint="Credited and lost cores end here."
          />
        </View>
      }
      renderItem={({ item }) => {
        const { icon, detail } = line(item);
        const sum = sayMoney(
          item.end?.kind === 'credited' ? item.end.amount : item.charge,
          prefs.coin,
        );
        return (
          <View style={sides}>
            <RowButton
              icon={icon}
              title={item.part}
              detail={detail}
              trailing={<Txt kind="part">{sum}</Txt>}
              spokenSum={sum}
              onPress={() => router.navigate({ pathname: '/core', params: { id: item.id } })}
            />
          </View>
        );
      }}
    />
  );
}

function Totals({ closed, coin }: { closed: Closed; coin: Coin }) {
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        <Sum icon="done" tone="good" word="Credited" sum={sayMoney(closed.credited, coin)} />
        <Sum icon="warning" tone="soon" word="Short" sum={sayMoney(closed.short, coin)} />
        <Sum icon="void" tone="late" word="Lost" sum={sayMoney(closed.lost, coin)} />
      </View>
      <Part head="By supplier">
        {closed.bySupplier.map(({ supplier, count, credited, short, lost }) => (
          <View key={supplier.id} accessible>
            <Txt kind="strong">
              {supplier.name}, {sayCores(count)}
            </Txt>
            <Txt kind="small" tone="dim">
              {sayMoney(credited, coin)} credited, {sayMoney(short, coin)} short,{' '}
              {sayMoney(lost, coin)} lost
            </Txt>
          </View>
        ))}
      </Part>
    </>
  );
}

function Sum({
  icon,
  tone,
  word,
  sum,
}: {
  icon: IconName;
  tone: keyof Paint;
  word: string;
  sum: string;
}) {
  const paint = usePaint();
  return (
    <View accessible style={{ minWidth: 92 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Icon name={icon} size={16} color={paint[tone]} />
        <Txt kind="small" tone={tone} style={{ fontWeight: '600' }}>
          {word}
        </Txt>
      </View>
      <Txt kind="figure">{sum}</Txt>
    </View>
  );
}
