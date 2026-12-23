import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { BoardCounts, BoardStatus, UnitRow } from '../../domain/board.ts';
import type { DateKey } from '../../domain/dates.ts';
import { shortList } from '../../domain/display.ts';
import { encodeQueue, fullRound, nextCheck, roundQueue } from '../../domain/round.ts';
import { t, tn } from '../../i18n';
import { Badge, Button, Card } from '../components';
import { when } from '../format.ts';
import { fonts, space, statusLook, useHoldTheme } from '../theme.ts';
import { Text } from '../Text';

const SEGMENTS: readonly BoardStatus[] = ['out', 'due', 'noLimits', 'ok'];

function headline(counts: BoardCounts): { status: BoardStatus; title: string } {
  if (counts.out > 0) return { status: 'out', title: tn('hero.out', counts.out) };
  if (counts.due > 0) return { status: 'due', title: tn('hero.due', counts.due) };
  if (counts.ok > 0) return { status: 'ok', title: t('hero.ok') };
  return { status: 'noLimits', title: t('hero.noLimits') };
}

function subline(status: BoardStatus, board: readonly UnitRow[], today: DateKey): string | null {
  if (status === 'ok') {
    const next = nextCheck(board);
    return next?.dueAt ? t('row.next', { time: when(next.dueAt, today) }) : null;
  }
  return shortList(board.filter((r) => r.status === status).map((r) => r.unit.name), t('list.sep'));
}

/** What needs doing now, how the whole kitchen stands, and the button that starts a round. */
export function BoardHero({ board, counts, today }: { board: readonly UnitRow[]; counts: BoardCounts; today: DateKey }) {
  const { p } = useHoldTheme();
  const { status, title } = headline(counts);
  const waiting = roundQueue(board);
  const ids = waiting.length > 0 ? waiting : fullRound(board);
  const sub = subline(status, board, today);
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Badge look={statusLook(p, status)} size={52} />
        <View style={styles.words}>
          <Text testID="hero-title" style={[styles.title, { color: p.ink }]}>{title}</Text>
          {sub ? <Text style={[styles.sub, { color: p.muted }]} numberOfLines={2}>{sub}</Text> : null}
        </View>
      </View>
      <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {SEGMENTS.filter((s) => counts[s] > 0).map((s) => (
          <View key={s} style={[styles.segment, { flex: counts[s], backgroundColor: s === 'noLimits' ? p.rule : statusLook(p, s).ink }]} />
        ))}
      </View>
      {ids.length > 0 ? (
        <Button
          testID="start-round"
          icon="play"
          kind={waiting.length > 0 ? 'primary' : 'quiet'}
          label={t(waiting.length > 0 ? 'round.start' : 'round.all')}
          hint={t('round.hint')}
          onPress={() => router.push({ pathname: '/record', params: { round: encodeQueue(ids) } })}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  words: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.body, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  bar: { flexDirection: 'row', height: 8, gap: 3 },
  segment: { borderRadius: 4 },
});
