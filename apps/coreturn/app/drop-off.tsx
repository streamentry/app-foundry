import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import { useBoard } from '../src/keep/store.ts';
import { dropOffRun, sumOf, type Stop } from '../src/logic/board.ts';
import type { Day } from '../src/logic/day.ts';
import { sayMoney } from '../src/logic/money.ts';
import type { Prefs } from '../src/logic/prefs.ts';
import { sayTag, stubOf } from '../src/logic/tag.ts';
import { sayCores } from '../src/logic/words.ts';
import { Page } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { usePaint, useTallText, useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Empty } from '../src/views/Empty.tsx';

/** One block per parts counter, the tightest window first. What stays ticked is handed over together. */
export default function DropOffPage() {
  const { shop, prefs } = useBoard();
  const today = useToday();
  // Unticked ones are remembered, so a core that arrives later is ticked like the rest.
  const [left, setLeft] = useState<readonly string[]>([]);
  const run = dropOffRun(shop);
  const toggle = (id: string): void =>
    setLeft((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  if (run.length === 0)
    return (
      <Page>
        <Empty icon="truck" line="The van is empty" hint="Nothing to drop off." />
      </Page>
    );
  return (
    <Page>
      {run.map((stop) => (
        <Counter
          key={stop.supplier.id}
          stop={stop}
          left={left}
          onToggle={toggle}
          today={today}
          prefs={prefs}
        />
      ))}
    </Page>
  );
}

function Counter({
  stop,
  left,
  onToggle,
  today,
  prefs,
}: {
  stop: Stop;
  left: readonly string[];
  onToggle: (id: string) => void;
  today: Day;
  prefs: Prefs;
}) {
  const paint = usePaint();
  const tall = useTallText();
  const ticked = stop.cores.filter((c) => !left.includes(c.id));
  const sum = sayMoney(sumOf(ticked), prefs.coin);
  return (
    <View style={{ backgroundColor: paint.tag, borderTopWidth: 6, borderTopColor: paint.slab }}>
      <View
        style={{
          flexDirection: tall ? 'column' : 'row',
          alignItems: tall ? 'flex-start' : 'center',
          gap: 10,
          padding: 14,
        }}
      >
        <Icon name="storefront" size={24} weight="semibold" color={paint.ink} />
        <View style={{ flex: tall ? undefined : 1 }}>
          <Txt kind="part" accessibilityRole="header">
            {stop.supplier.name}
          </Txt>
          {stop.supplier.note === '' ? null : (
            <Txt kind="small" tone="dim">
              {stop.supplier.note}
            </Txt>
          )}
        </View>
        <Txt kind="figure">{sum}</Txt>
      </View>
      {stop.cores.map((core) => {
        const on = !left.includes(core.id);
        const { figure, unit, mood } = stubOf(core, today, prefs);
        return (
          <Pressable
            key={core.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={sayTag(core, stop.supplier.name, today, prefs)}
            onPress={() => onToggle(core.id)}
            style={({ pressed }) => ({
              minHeight: 60,
              flexDirection: tall ? 'column' : 'row',
              alignItems: tall ? 'flex-start' : 'center',
              gap: 12,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderTopWidth: 1,
              borderTopColor: paint.line,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icon name={on ? 'done' : 'todo'} size={26} color={on ? paint.ink : paint.dim} />
            <View style={{ flex: tall ? undefined : 1 }}>
              <Txt kind="strong">{core.part}</Txt>
              <Txt kind="small" tone="dim">
                {[sayMoney(core.charge, prefs.coin), core.receipt && `receipt ${core.receipt}`]
                  .filter(Boolean)
                  .join(', ')}
              </Txt>
            </View>
            {mood === 'over' || mood === 'soon' ? (
              <Icon
                name={mood === 'over' ? 'warning' : 'clock'}
                size={17}
                color={mood === 'over' ? paint.late : paint.soon}
              />
            ) : null}
            <Txt
              kind="small"
              tone={mood === 'over' ? 'late' : mood === 'soon' ? 'soon' : 'dim'}
              style={{ fontWeight: '600' }}
            >
              {[figure === '0' ? null : figure, unit].filter(Boolean).join(' ')}
            </Txt>
          </Pressable>
        );
      })}
      <View style={{ flexDirection: 'row', padding: 14 }}>
        <PushButton
          label={`Hand over ${ticked.length}`}
          icon="storefront"
          look="hazard"
          wide
          spoken={`Hand over ${sayCores(ticked.length)} to ${stop.supplier.name}, ${sum}`}
          disabled={ticked.length === 0}
          onPress={() =>
            router.navigate({
              pathname: '/hand-over',
              params: { ids: ticked.map((c) => c.id).join(',') },
            })
          }
        />
      </View>
    </View>
  );
}
