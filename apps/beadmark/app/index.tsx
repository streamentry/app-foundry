import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  boardCounts,
  filterContinuityBoard,
  plural,
  STATUS_WORDS,
  type ContinuityFilter,
  type WelderContinuity,
} from '../src/domain';
import { review } from '../src/review';
import { useRecords } from '../src/state/AppState';
import {
  Banner,
  Button,
  EmptyCard,
  HeaderLink,
  PanelHeader,
  Readout,
  ScreenFrame,
  useListStyle,
} from '../src/ui/components';
import { WelderRow } from '../src/ui/continuity-ui';
import { space, useBeadTheme } from '../src/ui/theme';

function BoardHeader({
  board,
  count,
  filter,
  onFilter,
}: {
  board: readonly WelderContinuity[];
  count: number;
  filter: ContinuityFilter;
  onFilter: (filter: ContinuityFilter) => void;
}) {
  const { p } = useBeadTheme();
  const counts = boardCounts(board);
  const toggle = (status: Exclude<ContinuityFilter, 'all'>) =>
    onFilter(filter === status ? 'all' : status);
  return (
    <View>
      <PanelHeader
        reference={`BEADMARK · ${plural(count, 'WELDER', 'WELDERS')}`}
        title="Continuity"
        note={
          filter === 'all'
            ? 'Worked out from your inspection tickets. Welders closest to a lapse come first. Tap a count to filter.'
            : `Showing ${STATUS_WORDS[filter].toLowerCase()} processes. Tap the count again or another count to change the filter.`
        }
      />
      <View style={styles.links}>
        <HeaderLink label="Projects" onPress={() => router.push('/projects')} />
        <HeaderLink label="Add welder" onPress={() => router.push('/welder-form')} />
        <HeaderLink label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {count > 0 ? (
        <View style={styles.counts}>
          <Readout
            label="Lapsed"
            value={String(counts.lapsed)}
            unit="processes"
            color={counts.lapsed ? p.reject : p.muted}
            selected={filter === 'lapsed'}
            disabled={counts.lapsed === 0 && filter !== 'lapsed'}
            onPress={() => toggle('lapsed')}
          />
          <Readout
            label="Due soon"
            value={String(counts.dueSoon)}
            unit="processes"
            color={counts.dueSoon ? p.soon : p.muted}
            selected={filter === 'dueSoon'}
            disabled={counts.dueSoon === 0 && filter !== 'dueSoon'}
            onPress={() => toggle('dueSoon')}
          />
          <Readout
            label="OK"
            value={String(counts.ok)}
            unit="processes"
            color={counts.ok ? p.accept : p.muted}
            selected={filter === 'ok'}
            disabled={counts.ok === 0 && filter !== 'ok'}
            onPress={() => toggle('ok')}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function Board() {
  useReviewAtRest(review);
  const { loading, error, data, board } = useRecords();
  const listStyle = useListStyle(true, true);
  const [filter, setFilter] = useState<ContinuityFilter>('all');
  const shown = useMemo(() => filterContinuityBoard(board, filter), [board, filter]);
  const hasWelders = data.welders.length > 0;
  const filteredEmpty = hasWelders && filter !== 'all' && shown.length === 0;
  return (
    <ScreenFrame
      footer={
        hasWelders ? (
          <Button label="Log inspection" onPress={() => router.push('/inspect')} />
        ) : (
          <Button label="Add welder" onPress={() => router.push('/welder-form')} />
        )
      }
    >
      <FlashList
        data={shown as WelderContinuity[]}
        keyExtractor={(item) => item.welder.id}
        contentContainerStyle={listStyle}
        ListHeaderComponent={
          <View>
            {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
            <BoardHeader
              board={board}
              count={data.welders.length}
              filter={filter}
              onFilter={setFilter}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator accessibilityLabel="Loading records" />
          ) : filteredEmpty ? (
            <EmptyCard
              title={`No ${STATUS_WORDS[filter].toLowerCase()} processes`}
              text="Tap the selected count again to show all welders."
            />
          ) : (
            <EmptyCard
              title="Start with a welder."
              text="Add a welder, then the processes they are qualified in. Log each inspection and BeadMark works out how long each process has left in your continuity window. Your records stay on this device."
            />
          )
        }
        renderItem={({ item }) => (
          <WelderRow
            item={item}
            onPress={() =>
              router.push({ pathname: '/welder/[id]', params: { id: item.welder.id } })
            }
          />
        )}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  links: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.s,
    marginTop: -space.m,
    marginBottom: space.m,
  },
  counts: { flexDirection: 'row', gap: space.s, marginBottom: space.l },
});
