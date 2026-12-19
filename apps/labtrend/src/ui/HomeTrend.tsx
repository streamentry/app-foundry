import { useMemo, useState } from 'react';
import { PixelRatio, StyleSheet, Text, View } from 'react-native';
import {
  accessibilitySummary, annotate, buildChart, resultsOfTest, SPANS,
  type MedEvent, type Result, type Test,
} from '../domain/index.ts';
import { t } from '../i18n';
import { useApp } from '../state/AppState';
import { TrendChart } from './chart/TrendChart';
import { Button } from './components';
import { Chip } from './fields';
import { LatestValue } from './LatestValue';
import { ResultsTable } from './ResultsTable';
import { summaryFormat } from './format';
import { space, useLabTheme } from './theme';

/** The top of Home: span chips, the chart (or its table), a spoken-style summary line and the latest value. */
export function HomeTrend({ test, results, events }: { test: Test; results: readonly Result[]; events: readonly MedEvent[] }) {
  const { p } = useLabTheme();
  const { span, setSpan, today, sep } = useApp();
  const largeText = PixelRatio.getFontScale() >= 1.5;
  const [table, setTable] = useState(largeText);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const data = useMemo(() => {
    const own = resultsOfTest(results, test.id);
    const views = annotate(test, own);
    const byId = new Map(views.map((v) => [v.result.id, v] as const));
    const model = buildChart({ test, results: own, events, span, today });
    const windowViews = model.points.flatMap((pt) => { const v = byId.get(pt.id); return v ? [v] : []; });
    return { views, byId, model, summary: accessibilitySummary(test, windowViews, summaryFormat(sep), t) };
  }, [test, results, events, span, today, sep]);

  const shown = selectedId ? data.byId.get(selectedId) : undefined;
  const view = shown ?? data.views[data.views.length - 1];
  const index = view ? data.views.indexOf(view) : -1;
  return (
    <View>
      <View style={styles.spans} accessibilityRole="radiogroup" accessibilityLabel={t.chartSpan}>
        {SPANS.map((s) => <Chip key={s} label={t.spanLabels[s]} on={s === span} onPress={() => { setSelectedId(null); setSpan(s); }} />)}
      </View>
      {table ? (
        <View style={styles.pad}><ResultsTable test={test} model={data.model} views={data.byId} events={events} sep={sep} /></View>
      ) : (
        <TrendChart test={test} model={data.model} views={data.byId} selectedId={selectedId} onSelect={setSelectedId} sep={sep} thinLabels={largeText} />
      )}
      <View style={styles.pad}>
        <Text accessibilityRole="summary" style={[styles.summary, { color: p.muted }]}>{data.summary}</Text>
        <Button kind="quiet" icon={table ? 'chart' : 'list'} label={table ? t.showChart : t.viewAsTable} accessibilityLabel={table ? t.showTheChart : t.viewResultsTable} onPress={() => setTable((v) => !v)} />
        {view ? <View style={styles.latest}><LatestValue test={test} view={view} previous={index > 0 ? data.views[index - 1]?.result : undefined} sep={sep} selected={Boolean(shown)} /></View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  spans: { flexDirection: 'row', gap: space.s, paddingHorizontal: 20, paddingBottom: space.s },
  pad: { paddingHorizontal: 20 },
  summary: { fontSize: 14, lineHeight: 20, marginTop: space.s },
  latest: { marginTop: space.m },
});
