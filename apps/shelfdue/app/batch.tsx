import { Alert, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { dayOf, daysBetween, showDay, weekdayName } from '../src/domain/dates.ts';
import { showMoney } from '../src/domain/money.ts';
import { actionsOf, addAction, deleteBatch, standing, undoLast } from '../src/domain/shop.ts';
import type { Action } from '../src/domain/types.ts';
import { answeredStep, daysWord, needOf, stageOn } from '../src/domain/walk.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { back, go, once } from '../src/nav.ts';
import { review } from '../src/review.ts';
import { askAboutNotes } from '../src/services/nudges.ts';
import { useShop } from '../src/store.ts';
import {
  AisleHead,
  DateBlock,
  Empty,
  IconButton,
  Label,
  Line,
  MainAction,
  QuietAction,
  Screen,
  StateChip,
  Sticker,
  toneOf,
} from '../src/ui/kit.tsx';
import { usePaint } from '../src/ui/theme.ts';
import { Figure, Text, Word } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';

const units = (n: number): string => (n === 1 ? '1 unit' : `${n} units`);

export default function BatchScreen() {
  const p = usePaint();
  const today = useToday();
  const track = useTrack();
  const { shop, settings } = useShop();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const batch = shop.batches.find((b) => b.id === id);
  const product = batch && shop.products.find((x) => x.id === batch.productId);
  if (!batch || !product)
    return (
      <Screen>
        <Empty icon="calendar" headline="This batch is gone" hint="It was deleted." />
      </Screen>
    );

  const section = shop.sections.find((s) => s.id === product.sectionId);
  const acts = actionsOf(shop, batch.id);
  const st = standing(batch, acts);
  const daysLeft = daysBetween(today, batch.date);
  const stage = stageOn(daysLeft, product.leadDays);
  const need = st.closed
    ? 'fine'
    : needOf(stage, answeredStep(batch.date, product.leadDays, st.answerDays));
  const tone = toneOf(p, need);
  const step = stage === 'final' || stage === 'pull' ? 'final' : 'first';
  const money = (minor: number): string => showMoney(minor, settings.currency);

  const close = (): void => {
    saved();
    track('feature_used', { feature: 'batch_closed' });
    review.completed();
    askAboutNotes();
    back();
  };
  const soldOut = (): void =>
    Alert.alert('Sold out?', 'The batch is closed with nothing pulled.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sold out',
        onPress: () =>
          once(() => {
            const done = act((s) =>
              addAction(s, {
                id: newId(),
                batchId: batch.id,
                kind: 'sold',
                day: dayOf(Date.now()),
                at: Date.now(),
                left: 0,
                pct: 0,
                step: null,
              }),
            );
            if (done) close();
          }),
      },
    ]);
  const keep = (): void =>
    once(() => {
      const done = act((s) =>
        addAction(s, {
          id: newId(),
          batchId: batch.id,
          kind: 'keep',
          day: dayOf(Date.now()),
          at: Date.now(),
          left: st.left,
          pct: 0,
          step,
        }),
      );
      if (done) {
        saved();
        back();
      }
    });
  const undo = (): void =>
    Alert.alert('Undo the last entry?', describe(acts.at(-1)), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Undo',
        style: 'destructive',
        onPress: () => once(() => act((s) => undoLast(s, batch.id))),
      },
    ]);
  const remove = (): void =>
    Alert.alert(
      'Delete this batch?',
      'Its entries go with it and leave Losses. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            once(() => {
              if (act((s) => deleteBatch(s, batch.id))) back();
            }),
        },
      ],
    );

  function describe(a: Action | undefined): string {
    if (!a) return '';
    if (a.kind === 'markdown') return `Marked down ${a.pct}%, ${units(a.left)} left`;
    if (a.kind === 'keep') return `Price kept, ${units(a.left)} left`;
    if (a.kind === 'sold') return 'Sold out';
    return `Pulled ${units(a.left)}`;
  }
  const iconOf = (a: Action) =>
    a.kind === 'markdown'
      ? 'tag'
      : a.kind === 'keep'
        ? 'skip'
        : a.kind === 'sold'
          ? 'ok'
          : 'refuse';

  return (
    <Screen gap={16}>
      <Label band={st.closed ? p.rail : tone.color} style={{ paddingVertical: 14, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <DateBlock
            day={batch.date}
            color={st.closed ? p.faded : tone.color}
            year={batch.date.slice(0, 4) !== today.slice(0, 4)}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: p.ink, fontSize: 21, fontWeight: '700' }}>{product.name}</Text>
            <Text style={{ color: p.faded, fontSize: 15 }}>
              {[
                section?.name ?? '',
                `${weekdayName(batch.date)} ${showDay(batch.date, settings.order, today)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          {st.pct > 0 ? <Sticker pct={st.pct} size={56} /> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <View>
            <Figure size={40} color={p.ink}>
              {st.closed ? String(batch.qty) : String(st.left)}
            </Figure>
            <Word size={14} color={p.faded}>
              {st.closed ? 'STOCKED' : `LEFT OF ${batch.qty}`}
            </Word>
          </View>
          {batch.priceMinor !== null ? (
            <View>
              <Figure size={24} color={p.ink}>
                {money(batch.priceMinor)}
              </Figure>
              <Word size={14} color={p.faded}>
                EACH
              </Word>
            </View>
          ) : null}
          <View style={{ flex: 1, alignItems: 'flex-end', gap: 4 }}>
            {st.closed ? (
              <Word size={16} color={p.faded}>
                Closed
              </Word>
            ) : (
              <>
                <StateChip need={need} />
                <Word size={15} color={tone.color}>
                  {daysWord(daysLeft)}
                </Word>
              </>
            )}
          </View>
        </View>
      </Label>

      {st.closed ? null : need === 'pull' ? (
        <>
          <MainAction
            label="Pull"
            icon="refuse"
            tone="pull"
            onPress={() => go({ pathname: '/mark', params: { id: batch.id, kind: 'pull' } })}
          />
          <QuietAction label="Sold out" icon="ok" onPress={soldOut} />
        </>
      ) : (
        <>
          <MainAction
            label="Mark down"
            icon="tag"
            tone="sticker"
            onPress={() => go({ pathname: '/mark', params: { id: batch.id, kind: 'markdown' } })}
          />
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {need !== 'fine' ? <QuietAction label="Keep price" icon="skip" onPress={keep} /> : null}
            <QuietAction label="Sold out" icon="ok" onPress={soldOut} />
            <QuietAction
              label="Pull"
              icon="refuse"
              color={p.pull}
              onPress={() => go({ pathname: '/mark', params: { id: batch.id, kind: 'pull' } })}
            />
          </View>
        </>
      )}

      <View style={{ gap: 8 }}>
        <AisleHead name="Entries" count={String(acts.length)} />
        <Label style={{ paddingVertical: 2 }}>
          <Line
            icon="add"
            title={`Logged with ${units(batch.qty)}`}
            note={`${weekdayName(batch.addedDay)} ${showDay(batch.addedDay, settings.order, today)}`}
            last={acts.length === 0}
          />
          {acts.map((a, i) => (
            <Line
              key={a.id}
              icon={iconOf(a)}
              title={describe(a)}
              note={`${weekdayName(a.day)} ${showDay(a.day, settings.order, today)}`}
              last={i === acts.length - 1}
              trailing={
                i === acts.length - 1 ? (
                  <IconButton icon="undo" label="Undo this entry" onPress={undo} />
                ) : undefined
              }
            />
          ))}
        </Label>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        {st.closed ? null : (
          <QuietAction
            label="Correct"
            icon="edit"
            onPress={() => go({ pathname: '/fix', params: { id: batch.id } })}
            spoken="Correct the date, units or price"
          />
        )}
        <QuietAction label="Delete" icon="delete" color={p.pull} onPress={remove} />
      </View>
    </Screen>
  );
}
