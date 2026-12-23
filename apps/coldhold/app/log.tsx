import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { groupByDay, recheckIndex } from '../src/domain/log.ts';
import { LOG_FILTERS, logRows, type LogFilter, type LogRow } from '../src/domain/logRows.ts';
import { t, tn, type MessageKey } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { Banner, Button, EmptyState, IconButton, SectionLabel } from '../src/ui/components';
import { Choice } from '../src/ui/forms';
import { dayTitle } from '../src/ui/format.ts';
import { ReadingRow } from '../src/ui/log/ReadingRow';
import { radius, space, useColumnPadding, useHoldTheme } from '../src/ui/theme.ts';
import { useLogData } from '../src/ui/useLogData.ts';
import { Text } from '../src/ui/Text';

const PAGE_DAYS = 14;
const FILTER_KEYS: Readonly<Record<LogFilter, MessageKey>> = { all: 'log.all', out: 'board.status.out', open: 'log.noRecheck' };

const dayMeta = (row: Extract<LogRow, { type: 'day' }>): string => [
  ...(row.readings ? [tn('count.reading', row.readings)] : []),
  ...(row.out ? [tn('count.out', row.out)] : []),
  ...(row.ticks ? [tn('count.done', row.ticks)] : []),
].join(' · ');

export default function Log() {
  const { p } = useHoldTheme();
  const padding = useColumnPadding();
  const { units, scale, today } = useHold();
  const [days, setDays] = useState(PAGE_DAYS);
  const [filter, setFilter] = useState<LogFilter>('all');
  const { data, error } = useLogData(days);
  const rechecks = useMemo(() => recheckIndex(data?.readings ?? []), [data]);
  const rows = useMemo(() => (data ? logRows(groupByDay(data.readings, data.ticks), filter, rechecks) : []), [data, filter, rechecks]);
  const nameById = useMemo(() => new Map(units.map((u) => [u.id, u.name])), [units]);

  const renderItem = ({ item }: { item: LogRow }) => {
    if (item.type === 'day') return <View style={styles.day}><SectionLabel>{dayTitle(item.date, today)}</SectionLabel><DayMeta text={dayMeta(item)} out={item.out > 0} /></View>;
    return (
      <View style={[styles.line, { backgroundColor: p.panel, borderColor: p.rule }, item.first && styles.first, item.last && styles.last]}>
        <ReadingRow reading={item.reading} title={nameById.get(item.reading.unitId) ?? t('log.unitRemoved')} scale={scale} recheck={rechecks.get(item.reading.id)} />
      </View>
    );
  };
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <Stack.Screen options={{ headerRight: () => <IconButton testID="open-report" icon="share" label={t('nav.report')} onPress={() => router.push('/report')} /> }} />
      <FlashList
        testID="log"
        data={rows}
        extraData={`${scale}${today}`}
        keyExtractor={(r) => r.key}
        getItemType={(r) => r.type}
        renderItem={renderItem}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={(
          <View>
            {error ? <Banner tone="error" text={error} /> : null}
            <Choice testID="filter" showLabel={false} label={t('log.show')} value={filter} onChange={setFilter} options={LOG_FILTERS.map((value) => ({ value, label: t(FILTER_KEYS[value]) }))} />
          </View>
        )}
        ListEmptyComponent={data
          ? <EmptyState look={filter === 'all' ? { ink: p.accent, soft: p.coldSoft, icon: 'document' } : { ink: p.ok, soft: p.okSoft, icon: 'done' }}
              title={t(filter === 'all' ? 'log.empty' : 'log.emptyFilter')} body={t('log.window', { days })} />
          : <ActivityIndicator style={styles.loading} accessibilityLabel={t('common.loading')} color={p.accent} />}
        ListFooterComponent={data ? <View style={styles.more}><Button testID="log-earlier" kind="quiet" icon="history" label={t('log.earlier')} onPress={() => setDays((d) => d + PAGE_DAYS)} /></View> : null}
        contentContainerStyle={[styles.content, padding]}
      />
    </View>
  );
}

function DayMeta({ text, out }: { text: string; out: boolean }) {
  const { p } = useHoldTheme();
  return <Text style={[styles.meta, { color: out ? p.out : p.muted }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingTop: space.m, paddingBottom: 48 },
  day: { marginBottom: space.s },
  meta: { fontSize: 14, lineHeight: 19, marginTop: -space.s },
  line: { borderStartWidth: StyleSheet.hairlineWidth, borderEndWidth: StyleSheet.hairlineWidth, borderTopWidth: StyleSheet.hairlineWidth },
  first: { borderTopStartRadius: radius.card, borderTopEndRadius: radius.card, paddingTop: space.xs },
  last: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomStartRadius: radius.card, borderBottomEndRadius: radius.card, paddingBottom: space.xs },
  loading: { marginTop: space.xxl },
  more: { marginTop: space.xl },
});
