import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { boardCounts, plural, type WelderContinuity } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, EmptyCard, HeaderLink, PanelHeader, Readout, ScreenFrame, useListStyle } from '../src/ui/components';
import { WelderRow } from '../src/ui/continuity-ui';
import { space, useBeadTheme } from '../src/ui/theme';

function BoardHeader({ board, count }: { board: readonly WelderContinuity[]; count: number }) {
  const { p } = useBeadTheme();
  const counts = boardCounts(board);
  return (
    <View>
      <PanelHeader
        reference={`BEADMARK · ${plural(count, 'WELDER', 'WELDERS')}`}
        title="Continuity"
        note="Worked out from your inspection tickets. Welders closest to a lapse come first."
      />
      <View style={styles.links}>
        <HeaderLink label="Projects" onPress={() => router.push('/projects')} />
        <HeaderLink label="Add welder" onPress={() => router.push('/welder-form')} />
        <HeaderLink label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {count > 0 ? (
        <View style={styles.counts}>
          <Readout label="Lapsed" value={String(counts.lapsed)} unit="processes" color={counts.lapsed ? p.reject : p.muted} />
          <Readout label="Due soon" value={String(counts.dueSoon)} unit="processes" color={counts.dueSoon ? p.soon : p.muted} />
          <Readout label="OK" value={String(counts.ok)} unit="processes" color={counts.ok ? p.accept : p.muted} />
        </View>
      ) : null}
    </View>
  );
}

export default function Board() {
  const { loading, error, data, board } = useRecords();
  const listStyle = useListStyle(true, true);
  const hasWelders = data.welders.length > 0;
  return (
    <ScreenFrame
      footer={hasWelders
        ? <Button label="Log inspection" onPress={() => router.push('/inspect')} />
        : <Button label="Add your first welder" onPress={() => router.push('/welder-form')} />}
    >
      <FlashList
        data={board as WelderContinuity[]}
        keyExtractor={(item) => item.welder.id}
        contentContainerStyle={listStyle}
        ListHeaderComponent={(
          <View>
            {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
            <BoardHeader board={board} count={data.welders.length} />
          </View>
        )}
        ListEmptyComponent={loading ? <ActivityIndicator accessibilityLabel="Loading records" /> : (
          <EmptyCard
            title="Start with a welder."
            text="Add a welder, then the processes they are qualified in. Log each inspection and BeadMark works out how long each process has left in your continuity window. Everything stays on this device."
          />
        )}
        renderItem={({ item }) => <WelderRow item={item} onPress={() => router.push({ pathname: '/welder/[id]', params: { id: item.welder.id } })} />}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.s, marginTop: -space.m, marginBottom: space.m },
  counts: { flexDirection: 'row', gap: space.s, marginBottom: space.l },
});
