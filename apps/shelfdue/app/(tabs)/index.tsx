import { useMemo } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showDay, weekdayName } from '../../src/domain/dates.ts';
import { addDays } from '../../src/domain/dates.ts';
import { nextWalkDay, walkOn } from '../../src/domain/walk.ts';
import { go } from '../../src/nav.ts';
import { useReviewAtRest } from '@foundry/review-request';
import { review } from '../../src/review.ts';
import { startEmpty, useShop } from '../../src/store.ts';
import { BatchRow } from '../../src/ui/BatchRow.tsx';
import { AisleHead, Empty, IconButton, Label, MainAction, QuietAction } from '../../src/ui/kit.tsx';
import { notSaved } from '../../src/ui/notSaved.ts';
import { sides, usePaint } from '../../src/ui/theme.ts';
import { Figure, Glyph, Head, Text, Word } from '../../src/ui/type.tsx';
import { useToday } from '../../src/useToday.ts';

const count = (n: number, one: string, many: string): string =>
  n === 1 ? `1 ${one}` : `${n} ${many}`;

export default function WalkScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const { shop, settings, blocked, aside } = useShop();
  // Asked only while this tab is still the one in front.
  useReviewAtRest(review);

  const walk = useMemo(() => walkOn(shop, today), [shop, today]);
  // Open batches of retired products still need their walk.
  const ready = shop.products.some((x) => !x.retired) || shop.batches.length > 0;
  const idle = walk.total === 0;
  const next = useMemo(
    () => (idle ? nextWalkDay(shop, addDays(today, 1), 60) : null),
    [idle, shop, today],
  );
  const marks = walk.first + walk.final;

  const startOver = (): void =>
    Alert.alert(
      'Start with an empty log?',
      'The data that could not be read stays on this device. Restore a backup afterwards (Settings) if you kept one.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start empty',
          style: 'destructive',
          onPress: () => {
            if (!startEmpty()) notSaved();
          },
        },
      ],
    );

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
            {`${weekdayName(today)} ${showDay(today, settings.order, today)}`}
          </Word>
          <Head size={32} color={p.ink}>
            Today's walk
          </Head>
        </View>
        <IconButton icon="list" label="Shop setup" onPress={() => go('/setup')} />
        <IconButton icon="settings" label="Settings" onPress={() => go('/settings')} />
      </View>

      {blocked ? (
        <Label band={p.pull} style={{ paddingVertical: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Glyph name="warning" size={20} color={p.pull} />
            <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700', flex: 1 }}>
              The saved log could not be read
            </Text>
          </View>
          <Text style={{ color: p.faded, fontSize: 15 }}>
            Nothing has been changed or deleted. Starting empty keeps it on this device.
          </Text>
          <QuietAction label="Start empty" icon="empty" onPress={startOver} color={p.pull} />
        </Label>
      ) : null}

      {!blocked && ready ? (
        <Label style={{ paddingVertical: 14 }}>
          <View
            accessible
            accessibilityLabel={
              walk.total === 0
                ? 'Nothing due today'
                : `${count(walk.total, 'batch', 'batches')} to check: ${walk.pull} to pull, ${marks} to mark down`
            }
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
          >
            <Figure size={64} color={walk.pull > 0 ? p.pull : walk.total > 0 ? p.mark : p.blue}>
              {walk.total}
            </Figure>
            <View style={{ flex: 1, gap: 6 }}>
              <Word size={18} color={p.ink}>
                {walk.total === 1 ? 'batch to check' : 'batches to check'}
              </Word>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Glyph name="refuse" size={15} color={walk.pull > 0 ? p.pull : p.faded} />
                  <Word size={15} color={walk.pull > 0 ? p.pull : p.faded}>
                    {`${walk.pull} pull`}
                  </Word>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Glyph name="tag" size={15} color={marks > 0 ? p.mark : p.faded} />
                  <Word size={15} color={marks > 0 ? p.mark : p.faded}>
                    {`${marks} mark down`}
                  </Word>
                </View>
              </View>
            </View>
          </View>
        </Label>
      ) : null}

      {!blocked && ready ? (
        <MainAction label="Add batch" icon="add" onPress={() => go('/add')} />
      ) : null}

      {!blocked && !ready ? (
        <Empty
          icon="tag"
          headline="No shelves yet"
          hint="Name your sections and the products you date-check."
        >
          <MainAction label="Set up shop" icon="add" onPress={() => go('/setup')} />
        </Empty>
      ) : null}

      {!blocked && ready && walk.total === 0 ? (
        <Empty
          icon="ok"
          headline={shop.batches.length === 0 ? 'Nothing logged yet' : 'Nothing due today'}
          hint={
            shop.batches.length === 0
              ? 'Add the batches on your shelves. Four digits each.'
              : next
                ? `Next: ${count(next.walk.total, 'batch', 'batches')} on ${weekdayName(next.day)} ${showDay(next.day, settings.order, today)}.`
                : 'No dates are coming up in the next two months.'
          }
        />
      ) : null}

      {blocked
        ? null
        : walk.stops.map((stop) => (
            <View key={stop.section.id} style={{ gap: 8 }}>
              <AisleHead name={stop.section.name} count={String(stop.lines.length)} />
              {stop.lines.map((line) => (
                <BatchRow
                  key={line.batch.id}
                  line={line}
                  today={today}
                  order={settings.order}
                  suggest={line.need === 'final' ? settings.finalPct : settings.firstPct}
                  onPress={() => go({ pathname: '/batch', params: { id: line.batch.id } })}
                />
              ))}
            </View>
          ))}

      {aside && !blocked ? (
        <Text style={{ color: p.faded, fontSize: 14 }}>
          An earlier log that could not be read is still on this device. Delete everything in
          Settings to remove it.
        </Text>
      ) : null}
    </ScrollView>
  );
}
