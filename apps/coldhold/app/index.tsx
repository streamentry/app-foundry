import { ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { groupByKind, type UnitRow } from '../src/domain/board.ts';
import { dayChecklist } from '../src/domain/checklist.ts';
import { KIND_KEYS, UNIT_KINDS } from '../src/domain/units.ts';
import { t } from '../src/i18n';
import { review } from '../src/review.ts';
import { useHold } from '../src/state/AppState';
import { BoardHero } from '../src/ui/board/BoardHero';
import { BoardLinks } from '../src/ui/board/BoardLinks';
import { QuickSetup } from '../src/ui/board/QuickSetup';
import { ReminderOffer } from '../src/ui/board/ReminderOffer';
import { Banner, Heading, IconButton, SectionLabel } from '../src/ui/components';
import { dayLong } from '../src/ui/format.ts';
import { Screen } from '../src/ui/Screen';
import { presetLook, useHoldTheme } from '../src/ui/theme.ts';
import { UnitCard } from '../src/ui/UnitCard';

const openUnit = ({ unit, status }: UnitRow): void => router.push(
  status === 'noLimits' ? { pathname: '/unit-form', params: { id: unit.id } } : { pathname: '/record', params: { unitId: unit.id } },
);

export default function Board() {
  const { p } = useHoldTheme();
  useReviewAtRest(review);
  const { loading, error, board, counts, scale, today, items, ticks, latest, remindersAsked } = useHold();
  const groups = groupByKind(board);
  const sections = dayChecklist(items, ticks, today);
  const total = sections.reduce((n, s) => n + s.rows.length, 0);
  const done = sections.reduce((n, s) => n + s.done, 0);
  const empty = !loading && !error && board.length === 0;

  return (
    <Screen headerless testID="board">
      <Heading
        eyebrow={dayLong(today)}
        title={t(empty ? 'setup.welcome' : 'nav.today')}
        right={<IconButton testID="open-settings" icon="settings" filled tone="ink" label={t('nav.settings')} onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={error} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel={t('common.loading')} color={p.accent} /> : null}
      {empty ? <QuickSetup /> : null}
      {board.length > 0 ? (
        <>
          <BoardHero board={board} counts={counts} today={today} />
          <BoardLinks done={done} total={total} units={board.length} />
          {!remindersAsked && latest.size > 0 ? <ReminderOffer /> : null}
        </>
      ) : null}
      {UNIT_KINDS.filter((kind) => groups[kind].length > 0).flatMap((kind) => [
        <SectionLabel key={kind} icon={kind === 'hot' ? presetLook(p, 'hot') : presetLook(p, 'freezer')}>{t(KIND_KEYS[kind])}</SectionLabel>,
        ...groups[kind].map((r) => <UnitCard key={r.unit.id} row={r} scale={scale} today={today} onPress={() => openUnit(r)} />),
      ])}
    </Screen>
  );
}
