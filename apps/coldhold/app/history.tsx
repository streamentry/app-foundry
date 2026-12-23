import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { unitReadings } from '../src/data/repository.ts';
import { dateKey, MS_PER_HOUR } from '../src/domain/dates.ts';
import { recheckIndex } from '../src/domain/log.ts';
import type { Reading } from '../src/domain/readings.ts';
import type { TempScale } from '../src/domain/temperature.ts';
import { chartModel, drift, trendStats, type TrendStats } from '../src/domain/trend.ts';
import type { HoldUnit } from '../src/domain/units.ts';
import { errorText, t } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { Banner, Button, Card, EmptyState, IconButton, SectionLabel } from '../src/ui/components';
import { limitsText } from '../src/ui/describe.ts';
import { Choice } from '../src/ui/forms';
import { dayTitle, moment } from '../src/ui/format.ts';
import { ReadingRow } from '../src/ui/log/ReadingRow';
import { showDifference, showTemp } from '../src/ui/numbers.ts';
import { Group } from '../src/ui/rows';
import { Screen } from '../src/ui/Screen';
import { fonts, space, tabular, tileLabel, useHoldTheme, useStacked } from '../src/ui/theme.ts';
import { TrendChart } from '../src/ui/TrendChart';
import { Text } from '../src/ui/Text';

/** Days shown, as the text values of the choice. */
type Span = '1' | '7' | '30';
const LIST_LIMIT = 60;

function Stat({ label, value, out = false }: { label: string; value: string; out?: boolean }) {
  const { p } = useHoldTheme();
  const stacked = useStacked();
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`} style={[styles.stat, stacked && styles.statStacked]}>
      <Text style={[styles.statValue, tabular, { color: out ? p.out : p.ink }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={[styles.statLabel, { color: p.muted }]} {...(stacked ? null : tileLabel(label))}>{label}</Text>
    </View>
  );
}

function Stats({ stats, scale }: { stats: TrendStats; scale: TempScale }) {
  const stacked = useStacked();
  return (
    <View style={[styles.stats, stacked && styles.statsStacked]}>
      <Stat label={t('stats.low')} value={showTemp(stats.low, scale)} />
      <Stat label={t('stats.mean')} value={showTemp(stats.mean, scale)} />
      <Stat label={t('stats.high')} value={showTemp(stats.high, scale)} />
      <Stat label={t('board.status.out')} value={String(stats.outCount)} out={stats.outCount > 0} />
    </View>
  );
}

function UnitHistory({ unit, all, now }: { unit: HoldUnit; all: readonly Reading[]; now: number }) {
  const { p } = useHoldTheme();
  const { scale, today } = useHold();
  const [span, setSpan] = useState<Span>('7');
  const from = now - Number(span) * 24 * MS_PER_HOUR;
  const shown = all.filter((r) => r.takenAt >= from);
  const stats = trendStats(shown);
  const model = chartModel(unit, shown, from, now);
  const crept = drift(unit, all);
  const rechecks = recheckIndex(all);
  return (
    <>
      <Card style={styles.card}>
        <View style={styles.limits}><Text style={[styles.limitText, { color: p.muted }]}>{limitsText(unit, scale)}</Text></View>
        <Choice testID="span" showLabel={false} label={t('history.span')} value={span} onChange={setSpan}
          options={[{ value: '1', label: t('span.day') }, { value: '7', label: t('span.week') }, { value: '30', label: t('span.month') }]} />
        {model ? <TrendChart model={model} maxLabel={unit.maxTenths === null ? null : showTemp(unit.maxTenths, scale)} minLabel={unit.minTenths === null ? null : showTemp(unit.minTenths, scale)}
          fromLabel={span === '1' ? moment(from, today) : dayTitle(dateKey(new Date(from)), today)} toLabel={t('chart.now')} /> : null}
        {stats ? <Stats stats={stats} scale={scale} /> : <EmptyState look={{ ink: p.accent, soft: p.coldSoft, icon: 'trend' }} title={t('history.empty')} />}
      </Card>
      {crept !== null ? <Banner tone="due" text={t('history.drift', { moved: showDifference(crept, scale) })} /> : null}
      {shown.length > 0 ? (
        <>
          <SectionLabel>{t('history.readings')}</SectionLabel>
          <Group plain>
            {shown.slice(0, LIST_LIMIT).map((r) => <ReadingRow key={r.id} reading={r} title={dayTitle(dateKey(new Date(r.takenAt)), today)} scale={scale} recheck={rechecks.get(r.id)} />)}
          </Group>
        </>
      ) : null}
    </>
  );
}

export default function History() {
  const { p } = useHoldTheme();
  const { unitId = '' } = useLocalSearchParams<{ unitId?: string }>();
  const { units, loading } = useHold();
  const unit = units.find((u) => u.id === unitId);
  const [loaded, setLoaded] = useState<{ readonly readings: Reading[]; readonly at: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    const at = Date.now();
    unitReadings(unitId, at - 30 * 24 * MS_PER_HOUR)
      .then((readings) => { if (active) setLoaded({ readings, at }); })
      .catch((e: unknown) => { if (active) setError(errorText(e, 'err.openLog')); });
    return () => { active = false; };
  }, [unitId]));

  if (!unit) return <Screen>{loading ? <ActivityIndicator color={p.accent} accessibilityLabel={t('common.loading')} /> : <EmptyState look={{ ink: p.muted, soft: p.well, icon: 'fridge' }} title={t('record.unitGone')} />}</Screen>;
  return (
    <Screen testID="history" footer={<Button testID="record-now" icon="thermometer" label={t('record.new')} onPress={() => router.push({ pathname: '/record', params: { unitId } })} />}>
      <Stack.Screen options={{ title: unit.name, headerRight: () => <IconButton testID="edit-unit" icon="edit" label={t('units.edit', { name: unit.name })} onPress={() => router.push({ pathname: '/unit-form', params: { id: unitId } })} /> }} />
      {error ? <Banner tone="error" text={error} /> : null}
      {loaded ? <UnitHistory unit={unit} all={loaded.readings} now={loaded.at} /> : <ActivityIndicator color={p.accent} accessibilityLabel={t('common.loading')} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  limits: { marginBottom: -space.s },
  limitText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  stats: { flexDirection: 'row', gap: space.s },
  statsStacked: { flexWrap: 'wrap', rowGap: space.m },
  stat: { flex: 1, gap: 2 },
  statStacked: { flexBasis: '45%' },
  statValue: { fontFamily: fonts.figure, fontSize: 19, fontWeight: '700' },
  statLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17 },
});
