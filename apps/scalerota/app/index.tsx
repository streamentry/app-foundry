import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import type { IconName } from '@foundry/icons';
import { router, useFocusEffect } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { useReviewAtRest } from '@foundry/review-request';
import {
  describeNextFeed, describeSinceMeal, formatGrams, SEX_LABELS, type AnimalSummary, type QuickAction,
} from '../src/domain/roster';
import { formatDayRelative } from '../src/domain/dates';
import { review } from '../src/review';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import {
  AnimalTile, Banner, Body, Button, EmptyState, IconButton, LampHeader, Screen, SectionLabel, UndoSnackbar, type QuickActionSpec,
} from '../src/ui/components';
import { useScaleTheme } from '../src/ui/theme';

const QUICK_WORD: Readonly<Record<QuickAction, string>> = { fed: 'Fed', refused: 'Refused', shed: 'Shed' };
const QUICK_ICON: Readonly<Record<QuickAction, IconName>> = { fed: 'feed', refused: 'refuse', shed: 'shed' };

interface Undoable { readonly token: string; readonly eventId: string; readonly message: string; readonly feed: boolean }

function subtitle(s: AnimalSummary): string {
  const a = s.animal;
  return [a.species, a.morph, a.sex === 'unknown' ? '' : SEX_LABELS[a.sex]].filter(Boolean).join(' · ');
}

function extraLine(s: AnimalSummary, today: string): string | null {
  const parts: string[] = [];
  if (s.refusals > 0) parts.push(`Refused the last ${s.refusals === 1 ? 'offer' : `${s.refusals} offers`}`);
  if (s.lastShed) parts.push(`Last shed ${formatDayRelative(s.lastShed.date, today)}`);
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
  // Never ask while an error banner shows or a save is running.
  useReviewAtRest(review, () => !error && !message);
  const here = useRef(true);
  const countedToken = useRef<string | null>(null);
  // Each quick-logged feeding counts once, when it can no longer be undone.
  const countFeed = (u: Undoable | null) => {
    if (!u?.feed || countedToken.current === u.token) return false;
    countedToken.current = u.token;
    review.completed();
    return true;
  };
  const calm = useRef(true);
  useEffect(() => {
    calm.current = !error && !message && !busy;
  });
  useFocusEffect(useCallback(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []));

  const addAnimal = () => {
    const gate = canAddAsset(PRO_PLAN, summaries.length, pro.isPro);
    router.push(gate.allowed ? '/animal-form' : { pathname: '/pro', params: { reason: 'animals' } });
  };

  const log = async (s: AnimalSummary, action: QuickAction) => {
    setBusy(true);
    setMessage(null);
    try {
      const event = await quickLog(s, action);
      countFeed(pending);
      setPending({ token: event.id, eventId: event.id, message: `${QUICK_WORD[action]} logged for ${s.animal.name}`, feed: action !== 'shed' });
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
      icon: QUICK_ICON[action],
      a11y: `Log ${QUICK_WORD[action].toLowerCase()} today for ${s.animal.name}`,
      onPress: () => void log(s, action),
    })),
    {
      key: 'weigh',
      label: 'WEIGH',
      icon: 'weight' as const,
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

  const settings = <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />;

  return (
    <Screen
      footer={summaries.length ? <Button icon="add" label="Add animal" onPress={addAnimal} /> : undefined}
      overlay={pending ? (
        <UndoSnackbar token={pending.token} message={pending.message} onUndo={() => void undoPending()} onTimeout={() => {
          if (countFeed(pending)) review.atRest(() => here.current && calm.current);
          setPending(null);
        }} />
      ) : null}
    >
      <LampHeader icon="animal" kicker={`Roster · ${today}`} title="Your animals" note={tally} right={settings} />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {message ? <Banner tone="error" text={message} onDismiss={() => setMessage(null)} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}

      {!loading && summaries.length === 0 ? (
        <EmptyState icon="animal" title="Label your first enclosure.">
          <Body muted>Tap Fed, Refused, Shed or Weigh on a tile. On this device, no account.</Body>
          <Button icon="add" label="Add animal" onPress={addAnimal} />
        </EmptyState>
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
            extra={extraLine(s, today)}
            actions={actionsFor(s)}
            disabled={busy}
            onOpen={() => router.push({ pathname: '/animal/[id]', params: { id: s.animal.id } })}
          />
        );
      })}

      {summaries.length > 0 ? (
        <>
          <SectionLabel icon="info">About these numbers</SectionLabel>
          <Body muted>
            Feeding days come only from your own intervals. ScaleRota doesn&apos;t assess health; if you&apos;re worried, contact a reptile vet.
          </Body>
        </>
      ) : null}

      {!pro.isPro && summaries.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one animal. Pro adds more animals, reminders, export and backup.</Body>
      ) : null}
    </Screen>
  );
}
