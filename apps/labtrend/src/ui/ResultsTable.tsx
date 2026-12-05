import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { EVENT_LABELS, formatValue, type ChartModel, type DecimalSep, type MedEvent, type ResultView, type Test } from '../domain/index.ts';
import { dateText, percentText, signedText, valueText } from './format';
import { BandChip } from './status';
import { EVENT_ICON, space, tabular, useLabTheme } from './theme';

interface Line { readonly key: string; readonly date: string; readonly node: 'result' | 'event'; readonly view?: ResultView; readonly event?: MedEvent }

/** The text behind the chart: every result in the span, newest first, with medication changes on the same dates. */
export function ResultsTable({ test, model, views, events, sep }: {
  test: Test; model: ChartModel; views: ReadonlyMap<string, ResultView>; events: readonly MedEvent[]; sep: DecimalSep;
}) {
  const { p } = useLabTheme();
  const lines: Line[] = [
    ...model.points.flatMap((pt) => { const view = views.get(pt.id); return view ? [{ key: pt.id, date: pt.date, node: 'result' as const, view }] : []; }),
    ...events.filter((e) => e.date >= model.start && e.date <= model.end).map((e, i) => ({ key: `e${i}${e.date}${e.medicationId}${e.kind}`, date: e.date, node: 'event' as const, event: e })),
  ].sort((a, b) => (a.date === b.date ? (a.node === 'result' ? -1 : 1) : a.date < b.date ? 1 : -1));
  if (lines.length === 0) return <Text style={[styles.empty, { color: p.muted }]}>No results in this span.</Text>;
  return (
    <View accessibilityRole="list" accessibilityLabel={`${test.name} results as a table`}>
      {lines.map((l) => (l.view ? <ResultLine key={l.key} test={test} view={l.view} sep={sep} /> : l.event ? <EventLine key={l.key} event={l.event} sep={sep} /> : null))}
    </View>
  );
}

function ResultLine({ test, view, sep }: { test: Test; view: ResultView; sep: DecimalSep }) {
  const { p } = useLabTheme();
  const value = `${valueText(view.result.mantissa, test.decimals, sep)}${view.result.unit ? ` ${view.result.unit}` : ''}`;
  const change = view.change && view.change.direction !== 'same'
    ? `${signedText(view.change.delta, test.decimals, sep)}${view.change.bps === null ? '' : ` (${percentText(view.change.bps, sep)})`}` : view.change ? 'No change' : view.unitChanged ? 'Unit changed' : '';
  return (
    <View accessible accessibilityLabel={`${dateText(view.result.date)}, ${value}${change ? `, ${change}` : ''}`} style={[styles.line, { borderBottomColor: p.rule }]}>
      <Text style={[styles.date, { color: p.muted }]}>{dateText(view.result.date)}</Text>
      <Text style={[styles.value, tabular, { color: p.ink }]}>{value}</Text>
      <Text style={[styles.change, tabular, { color: p.muted }]}>{change}</Text>
      <BandChip band={view.band} />
    </View>
  );
}

function EventLine({ event, sep }: { event: MedEvent; sep: DecimalSep }) {
  const { p } = useLabTheme();
  const dose = event.doseMantissa !== null && event.doseDecimals !== null ? ` ${formatValue(event.doseMantissa, event.doseDecimals, sep)} ${event.doseUnit}` : '';
  const text = `${EVENT_LABELS[event.kind]}: ${event.name}${dose}`;
  return (
    <View accessible accessibilityLabel={`${dateText(event.date)}, medication. ${text}`} style={[styles.line, { borderBottomColor: p.rule }]}>
      <Text style={[styles.date, { color: p.muted }]}>{dateText(event.date)}</Text>
      <Icon name={EVENT_ICON[event.kind]} size={16} color={p.muted} />
      <Text style={[styles.eventText, { color: p.ink }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 15, paddingVertical: space.l },
  line: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  date: { fontSize: 14, minWidth: 96 },
  value: { fontSize: 17, fontWeight: '600' },
  change: { fontSize: 14, flex: 1 },
  eventText: { fontSize: 15, flex: 1 },
});
