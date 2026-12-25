import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { historyOf, itemKey, type History, type HistoryRow } from '../src/domain/items.ts';
import { writeAmount, writeMoney, writePercent } from '../src/domain/typed.ts';
import type { Money, Unit } from '../src/domain/types.ts';
import { WHY } from '../src/domain/why.ts';
import { useLedger } from '../src/state/ledger.ts';
import { shortDay } from '../src/ui/dates.ts';
import { Heading, Leader, Remark } from '../src/ui/Leader.tsx';
import { useColors } from '../src/ui/look.ts';
import { Inset, Rule } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { ITEM, SPOKEN, TICKET } from '../src/words.ts';

/** With its sign, because it is a change: +1.2 or -0.4. */
const signed = (text: string, n: number): string => (n > 0 ? `+${text}` : text);
const points = (tenths: number): string =>
  tenths === 0
    ? ITEM.same
    : ITEM.points(
        signed(writeAmount(tenths * 10, { symbol: '', decimals: 2 }).slice(0, -1), tenths),
      );

type Look = { readonly unit: Unit; readonly money: Money };

function costText(cost: HistoryRow['cost'], { unit, money }: Look): string {
  return cost.ok ? `${writeMoney(cost.value, money)}${TICKET.each(unit)}` : WHY[cost.why];
}

/** One test: its yield as a bar against the whole piece, and what changed since the one before. */
function TestLine({ row, mark, look }: { row: HistoryRow; mark: string | null; look: Look }) {
  const colors = useColors();
  const { test, change, faulty } = row;
  const tenths = row.yield.ok ? row.yield.value : 0;
  const day = shortDay(test.date);
  const cost = costText(row.cost, look);
  const costAloud = cost.replace(TICKET.each(look.unit), ` ${SPOKEN.per[look.unit]}`);
  const moved = change
    ? [
        points(change.yield),
        change.cost === null
          ? null
          : `${signed(writeMoney(change.cost, look.money), change.cost)}${TICKET.each(look.unit)}`,
      ]
        .filter((t) => t !== null)
        .join(' · ')
    : faulty
      ? ITEM.faulty
      : ITEM.first;
  const who = [day, test.supplier.trim()].filter((t) => t !== '').join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${who}. ${TICKET.yield} ${writePercent(tenths)}, ${faulty ? '' : costAloud}. ${mark ?? ''} ${moved} ${change ? ITEM.before : ''}`}
      onPress={() => router.push({ pathname: '/test', params: { id: test.id } })}
      style={({ pressed }) => ({ backgroundColor: pressed ? colors.sheet : undefined })}
    >
      <Inset top={12} gap={4}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Say as="line" style={{ flexGrow: 1 }}>
            {writePercent(tenths)}
          </Say>
          {faulty ? <Icon name="warning" size={16} color={colors.ink} /> : null}
          {mark ? (
            <>
              <Icon
                name={mark === ITEM.best ? 'chevronUp' : 'chevronDown'}
                size={16}
                color={colors.ink}
              />
              <Say as="small">{mark}</Say>
            </>
          ) : null}
          <Say as="small" color="soft">
            {who}
          </Say>
        </View>
        <View
          style={{
            height: 14,
            borderWidth: 1,
            borderColor: colors.ink,
            backgroundColor: colors.sheet,
          }}
        >
          <View
            style={{
              width: `${Math.min(100, tenths / 10)}%`,
              flex: 1,
              backgroundColor: colors.cut,
            }}
          />
        </View>
        <Say as="small" color="soft" style={{ marginBottom: 12 }}>
          {faulty ? moved : `${cost} · ${moved}`}
        </Say>
        <Rule />
      </Inset>
    </Pressable>
  );
}

function Suppliers({ suppliers, look }: { suppliers: History['suppliers']; look: Look }) {
  if (suppliers.length < 2) return null;
  return (
    <>
      <Heading>{ITEM.suppliers}</Heading>
      {suppliers.map((s) => {
        const name = s.name || ITEM.noSupplier;
        const share = s.yield.ok ? writePercent(s.yield.value) : '';
        const cost = costText(s.cost, look);
        return (
          <Leader
            key={name}
            icon="truck"
            name={name}
            figure={share}
            spoken={`${name}: ${TICKET.yield} ${share}, ${cost}`}
            below={
              <Say as="small" color="soft">
                {cost}
              </Say>
            }
          />
        );
      })}
    </>
  );
}

export default function ItemPage() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { tests } = useLedger();
  const colors = useColors();
  const history = useMemo(
    () => historyOf(tests.filter((t) => itemKey(t.item) === key)),
    [tests, key],
  );
  const { rows, suppliers, best, worst } = history;
  // The page speaks for the newest test that can be compared.
  const sound = rows.find((r) => !r.faulty);
  const newest = sound ?? rows[0];
  if (!newest) return <Gone />;
  const look: Look = { unit: newest.test.unit, money: newest.test.money };
  const share = newest.yield.ok ? writePercent(newest.yield.value) : '';
  const markOf = (id: string): string | null =>
    id === best?.id ? ITEM.best : id === worst?.id ? ITEM.worst : null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <FlashList
        data={[...rows]}
        keyExtractor={(row) => row.test.id}
        renderItem={({ item: row }) => (
          <TestLine row={row} mark={markOf(row.test.id)} look={look} />
        )}
        ListFooterComponent={<View style={{ height: 40 }} />}
        ListHeaderComponent={
          <Inset top={8}>
            <Say as="title" accessibilityRole="header">
              {newest.test.item.trim()}
            </Say>
            {sound ? (
              <>
                <Say as="balance">{share}</Say>
                <Say color="soft">{TICKET.yield}</Say>
              </>
            ) : (
              <Remark icon="warning">{ITEM.noneSound}</Remark>
            )}
            {newest.change ? (
              <Remark icon="trend">{`${points(newest.change.yield)} ${ITEM.before}`}</Remark>
            ) : null}
            <Suppliers suppliers={suppliers} look={look} />
            <Heading>{ITEM.tests}</Heading>
          </Inset>
        }
      />
    </View>
  );
}
