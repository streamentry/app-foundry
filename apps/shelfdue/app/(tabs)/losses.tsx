import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { monthName, monthOf, shiftMonth } from '../../src/domain/dates.ts';
import {
  ORDER_LESS_DAYS,
  closedIn,
  monthLosses,
  monthsWithEntries,
  orderLess,
} from '../../src/domain/losses.ts';
import { showMoney } from '../../src/domain/money.ts';
import { showDay } from '../../src/domain/dates.ts';
import { go, once } from '../../src/nav.ts';
import { shareActions, shareBatches } from '../../src/services/files.ts';
import { useShop } from '../../src/store.ts';
import { AisleHead, Empty, IconButton, Label, Line } from '../../src/ui/kit.tsx';
import { sides, usePaint } from '../../src/ui/theme.ts';
import { Figure, Glyph, Head, Text, Word } from '../../src/ui/type.tsx';
import { useToday } from '../../src/useToday.ts';

/** Closed batches listed under a month before the list is cut. */
const CLOSED_SHOWN = 40;
const units = (n: number): string => (n === 1 ? '1 unit' : `${n} units`);

export default function LossesScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const track = useTrack();
  const { shop, settings, blocked } = useShop();
  const current = monthOf(today);
  const [month, setMonth] = useState(current);

  const months = monthsWithEntries(shop, current);
  const oldest = months.at(-1) ?? current;
  const m = monthLosses(shop, month);
  const closed = closedIn(shop, month);
  const less = orderLess(shop, today);
  const money = (minor: number): string => showMoney(minor, settings.currency);
  const priced = m.pulledValue > 0;
  const most = Math.max(1, ...m.byProduct.map((r) => (priced ? r.pulledValue : r.pulledUnits)));
  const share = m.stockedUnits > 0 ? Math.round((m.pulledUnits / m.stockedUnits) * 100) : 0;
  const empty = shop.batches.length === 0;

  const send = (make: () => Promise<void>): void =>
    once(() => {
      make().then(
        () => track('feature_used', { feature: 'csv_sheet_made' }),
        (e: unknown) => Alert.alert('Not shared', e instanceof Error ? e.message : 'Try again.'),
      );
    });

  return (
    <ScrollView
      style={{ backgroundColor: p.steel }}
      contentContainerStyle={{
        ...sides(inset),
        paddingTop: inset.top + 8,
        paddingBottom: 28,
        gap: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Word size={15} color={p.faded} style={{ textTransform: 'uppercase' }}>
            What dates cost
          </Word>
          <Head size={32} color={p.ink}>
            {monthName(month)}
          </Head>
        </View>
        <IconButton
          icon="chevronLeft"
          label="Month before"
          onPress={() => setMonth(shiftMonth(month, -1))}
          disabled={month <= oldest}
        />
        <IconButton
          icon="chevronRight"
          label="Month after"
          onPress={() => setMonth(shiftMonth(month, 1))}
          disabled={month >= current}
        />
      </View>

      {m.closed === 0 && m.markdowns === 0 ? (
        <Empty
          icon="trend"
          headline={blocked ? 'The log could not be read' : 'Nothing closed this month'}
          hint={
            blocked
              ? 'Open the Walk tab to see what can be done.'
              : 'Pulled and sold-out batches add up here.'
          }
        />
      ) : (
        <>
          <Label band={m.pulledUnits > 0 ? p.pull : p.blue} style={{ paddingVertical: 14, gap: 4 }}>
            <View
              accessible
              accessibilityLabel={
                priced
                  ? `${money(m.pulledValue)} pulled, ${units(m.pulledUnits)}`
                  : `${units(m.pulledUnits)} pulled`
              }
            >
              <Figure
                size={56}
                color={m.pulledUnits > 0 ? p.pull : p.blue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {priced ? money(m.pulledValue) : String(m.pulledUnits)}
              </Figure>
              <Word size={17} color={p.ink}>
                {priced
                  ? `pulled · ${units(m.pulledUnits)}`
                  : m.pulledUnits === 1
                    ? 'unit pulled'
                    : 'units pulled'}
              </Word>
            </View>
            {m.unpricedUnits > 0 && priced ? (
              <Text style={{ color: p.faded, fontSize: 14 }}>
                {`${units(m.unpricedUnits)} had no price and are not in the amount.`}
              </Text>
            ) : null}
          </Label>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Label grow style={{ paddingVertical: 12, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Glyph name="tag" size={15} color={p.mark} />
                <Word size={14} color={p.mark}>
                  MARKDOWNS
                </Word>
              </View>
              <Figure size={26} color={p.ink}>
                {String(m.markdowns)}
              </Figure>
              <Text style={{ color: p.faded, fontSize: 13 }}>
                {m.markdownValue > 0 ? `up to ${money(m.markdownValue)} off` : 'no priced cuts'}
              </Text>
            </Label>
            <Label grow style={{ paddingVertical: 12, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Glyph name="ok" size={15} color={p.blue} />
                <Word size={14} color={p.blue}>
                  SOLD OUT
                </Word>
              </View>
              <Figure size={26} color={p.ink}>
                {`${m.soldOut} of ${m.closed}`}
              </Figure>
              <Text style={{ color: p.faded, fontSize: 13 }}>
                {`${share}% of stocked units pulled`}
              </Text>
            </Label>
          </View>

          {m.byProduct.length > 0 ? (
            <View style={{ gap: 8 }}>
              <AisleHead name="Pulled, by product" />
              <Label style={{ paddingVertical: 6 }}>
                {m.byProduct.map((r, i) => {
                  const size = priced ? r.pulledValue : r.pulledUnits;
                  return (
                    <View
                      key={r.product.id}
                      accessible
                      accessibilityLabel={`${r.product.name}: ${units(r.pulledUnits)}${r.pulledValue > 0 ? `, ${money(r.pulledValue)}` : ''}`}
                      style={{
                        paddingVertical: 10,
                        gap: 6,
                        borderBottomWidth: i === m.byProduct.length - 1 ? 0 : 1,
                        borderBottomColor: p.rule,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                        <Text
                          style={{ color: p.ink, fontSize: 16, fontWeight: '600', flex: 1 }}
                          numberOfLines={1}
                        >
                          {r.product.name}
                        </Text>
                        <Word size={16} color={p.ink}>
                          {r.pulledValue > 0
                            ? `${money(r.pulledValue)} · ${r.pulledUnits}`
                            : units(r.pulledUnits)}
                        </Word>
                      </View>
                      <View style={{ height: 8, backgroundColor: p.pullWash, borderRadius: 2 }}>
                        <View
                          style={{
                            height: 8,
                            width: `${Math.max(3, Math.round((size / most) * 100))}%`,
                            backgroundColor: p.pull,
                            borderRadius: 2,
                          }}
                        />
                      </View>
                    </View>
                  );
                })}
              </Label>
            </View>
          ) : null}
        </>
      )}

      {closed.length > 0 ? (
        <View style={{ gap: 8 }}>
          <AisleHead name="Closed this month" count={String(closed.length)} />
          <Label style={{ paddingVertical: 2 }}>
            {closed.slice(0, CLOSED_SHOWN).map((c, i, all) => (
              <Line
                key={c.batch.id}
                icon={c.end.kind === 'pull' ? 'refuse' : 'ok'}
                color={c.end.kind === 'pull' ? p.pull : undefined}
                title={c.product.name}
                note={`${c.end.kind === 'pull' ? `Pulled ${units(c.end.left)}` : 'Sold out'} · ${showDay(c.end.day, settings.order, today)}`}
                onPress={() => go({ pathname: '/batch', params: { id: c.batch.id } })}
                last={i === all.length - 1}
              />
            ))}
          </Label>
          <Text style={{ color: p.faded, fontSize: 13 }}>
            {closed.length > CLOSED_SHOWN
              ? `The latest ${CLOSED_SHOWN}. Open one to undo a wrong entry.`
              : 'Open one to undo a wrong entry.'}
          </Text>
        </View>
      ) : null}

      {less.length > 0 ? (
        <View style={{ gap: 8 }}>
          <AisleHead name="Order less" />
          <Label band={p.mark} style={{ paddingVertical: 4 }}>
            {less.map((r, i) => (
              <Line
                key={r.product.id}
                icon="cart"
                title={r.product.name}
                note={`${r.share}% pulled: ${r.pulledUnits} of ${r.stockedUnits}, in ${r.pulledBatches} batches`}
                last={i === less.length - 1}
              />
            ))}
          </Label>
          <Text style={{ color: p.faded, fontSize: 13 }}>
            {`Pulled from two or more batches in the last ${ORDER_LESS_DAYS} days, a quarter or more of what was stocked.`}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <AisleHead name="Records" />
        <Label style={{ paddingVertical: 2 }}>
          <Line
            icon="exportTable"
            title="Batches sheet"
            note="CSV, one row per batch"
            onPress={() => send(() => shareBatches(shop, settings.currency.decimals))}
            disabled={blocked || empty}
          />
          <Line
            icon="exportTable"
            title="Entries sheet"
            note="CSV, every markdown and pull"
            onPress={() => send(() => shareActions(shop, settings.currency.decimals))}
            disabled={blocked || empty}
            last
          />
        </Label>
      </View>
    </ScrollView>
  );
}
