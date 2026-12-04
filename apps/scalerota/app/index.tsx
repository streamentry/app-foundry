import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import {
  describeNextFeed, describeSinceMeal, formatGrams, SEX_LABELS, type AnimalSummary, type QuickAction,
} from '../src/domain/roster';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { AnimalTile, Banner, Body, Button, LampHeader, Screen, SectionLabel, UndoSnackbar, type QuickActionSpec } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useScaleTheme } from '../src/ui/theme';

const QUICK_WORD: Readonly<Record<QuickAction, string>> = { fed: 'Fed', refused: 'Refused', shed: 'Shed' };

interface Undoable { readonly token: string; readonly eventId: string; readonly message: string }

function subtitle(s: AnimalSummary): string {
  const a = s.animal;
  return [a.species, a.morph, a.sex === 'unknown' ? '' : SEX_LABELS[a.sex]].filter(Boolean).join(' · ');
}

function extraLine(s: AnimalSummary): string | null {
  const parts: string[] = [];
  if (s.refusals > 0) parts.push(`Refused the last ${s.refusals === 1 ? 'offer' : `${s.refusals} offers`}`);
  if (s.lastShed) parts.push(`Last shed ${s.lastShed.date}`);
  if (s.trend) parts.push(`Last weight ${formatGrams(s.trend.latest.grams)}`);
  return parts.length ? parts.join(' · ') : null;
}

export default function Roster() {
  const { p } = useScaleTheme();
  const { loading, error, summaries, today, quickLog, undo } = useRecords();
  const pro = usePro();
  const [pending, setPending] = useState<Undoable | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const addAnimal = () => {
    const gate = canAddAsset(PRO_PLAN, summaries.length, pro.isPro);
    router.push(gate.allowed ? '/animal-form' : { pathname: '/pro', params: { reason: 'animals' } });
  };

  const log = async (s: AnimalSummary, action: QuickAction) => {
    setBusy(true);
    setMessage(null);
    try {
      const event = await quickLog(s, action);
      setPending({ token: event.id, eventId: event.id, message: `${QUICK_WORD[action]} logged for ${s.animal.name}` });
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : 'That entry could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const undoPending = async () => {
    if (!pending) return;
    const current = pending;
    setPending(null);
    try {
      await undo(current.eventId);
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : 'That entry could not be removed.');
    }
  };

  const actionsFor = (s: AnimalSummary): QuickActionSpec[] => [
    ...(['fed', 'refused', 'shed'] as const).map((action) => ({
      key: action,
      label: QUICK_WORD[action].toUpperCase(),
      a11y: `Log ${QUICK_WORD[action].toLowerCase()} today for ${s.animal.name}`,
      onPress: () => void log(s, action),
    })),
    {
      key: 'weigh',
      label: 'WEIGH',
      a11y: `Log a weight for ${s.animal.name}`,
      onPress: () => router.push({ pathname: '/event-form', params: { animalId: s.animal.id, kind: 'weight' } }),
    },
  ];

  const pastDay = summaries.filter((s) => s.feedStatus === 'overdue').length;
  const feedToday = summaries.filter((s) => s.feedStatus === 'today').length;
  const tally = summaries.length
    ? [
      `${summaries.length} animal${summaries.length === 1 ? '' : 's'}`,
      feedToday ? `${feedToday} feeding day${feedToday === 1 ? '' : 's'} today` : '',
      pastDay ? `${pastDay} past feeding day${pastDay === 1 ? "" : "s"}` : '',
    ].filter(Boolean).join(' · ')
    : undefined;

  const settings = (
    <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={styles.settings}>
      <Text style={[styles.settingsText, { color: p.accent }]}>Settings</Text>
    </Pressable>
  );

  return (
    <Screen
      footer={<Button label={summaries.length ? 'Add an animal' : 'Add your first animal'} onPress={addAnimal} />}
      overlay={pending ? (
        <UndoSnackbar token={pending.token} message={pending.message} onUndo={() => void undoPending()} onTimeout={() => setPending(null)} />
      ) : null}
    >
      <LampHeader kicker={`Roster · ${today}`} title="Your animals" note={tally} right={settings} />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {message ? <Banner tone="error" text={message} onDismiss={() => setMessage(null)} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}

      {!loading && summaries.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.tile }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Label your first enclosure.</Text>
          <Body muted>
            Add an animal, then tap Fed, Refused, Shed or Weigh on its tile whenever it happens. ScaleRota keeps
            the dates and counts on this device, with no account.
          </Body>
        </View>
      ) : null}

      {summaries.map((s) => {
        const d = s.daysSinceMeal;
        return (
          <AnimalTile
            key={s.animal.id}
            name={s.animal.name}
            code={s.animal.enclosure || s.animal.species || 'No enclosure label'}
            subtitle={subtitle(s)}
            status={s.feedStatus}
            mealFigure={d === null ? '—' : d < 0 ? '?' : `${d}d`}
            mealCaption={d === null ? 'no meal logged' : 'since last meal'}
            mealA11y={describeSinceMeal(s)}
            feedLine={describeNextFeed(s)}
            extra={extraLine(s)}
            actions={actionsFor(s)}
            disabled={busy}
            onOpen={() => router.push({ pathname: '/animal/[id]', params: { id: s.animal.id } })}
          />
        );
      })}

      {summaries.length > 0 ? (
        <>
          <SectionLabel>About these numbers</SectionLabel>
          <Body muted>
            Feeding days come only from the interval you set for each animal. ScaleRota describes your entries and does
            not assess health. If you&apos;re worried about your animal, contact a reptile veterinarian.
          </Body>
        </>
      ) : null}

      {!pro.isPro && summaries.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one animal with unlimited logs. Pro adds more animals, feeding-day reminders, export and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  settings: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  settingsText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.display, fontSize: 24, fontWeight: '700', marginBottom: space.s },
});
