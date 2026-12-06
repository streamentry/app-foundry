import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_SUMMARY_TESTS, SPANS, SPAN_LABELS, type Span } from '../src/domain/index.ts';
import { shareSummaryPdf } from '../src/services/report';
import { useApp } from '../src/state/AppState';
import { ChartGlyph } from '../src/ui/chart/ChartGlyph';
import { Banner, Body, Button, EmptyState, Screen, SectionLabel } from '../src/ui/components';
import { Choice, Chip } from '../src/ui/fields';
import { dateText, summaryFormat } from '../src/ui/format';
import { space, useLabTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

/** Picks up to six tests and a span, then shares a one-page PDF from the share sheet. */
export default function Summary() {
  const { p } = useLabTheme();
  const { person, tests, results, medications, today, sep, span: homeSpan } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const withResults = tests.filter((t) => results.some((r) => r.testId === t.id));
  const [picked, setPicked] = useState<readonly string[]>(() => withResults.slice(0, MAX_SUMMARY_TESTS).map((t) => t.id));
  const [span, setSpan] = useState<Span>(homeSpan);

  if (withResults.length === 0 || !person) {
    return <Screen><EmptyState icon="document" title="No results to summarise" /></Screen>;
  }
  const toggle = (id: string) => {
    if (!picked.includes(id) && picked.length >= MAX_SUMMARY_TESTS) {
      setMessage({ tone: 'info', text: `One page holds ${MAX_SUMMARY_TESTS} tests. Turn one off to add another.` });
      return;
    }
    setMessage(null);
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  };
  const share = () => void run(async () => {
    await shareSummaryPdf({
      person, tests: withResults.filter((t) => picked.includes(t.id)), results, medications, span, today, fmt: summaryFormat(sep), formatDate: dateText,
    });
    return null;
  });
  const footer = <Button icon="share" label="Share PDF" accessibilityLabel="Make a one-page PDF and open the share sheet" onPress={share} disabled={busy || picked.length === 0} />;
  return (
    <Screen footer={footer}>
      <ChartGlyph />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <SectionLabel icon="chart">{`Tests (${picked.length} of ${MAX_SUMMARY_TESTS})`}</SectionLabel>
      <View style={styles.chips} accessibilityRole="menu" accessibilityLabel="Tests to include">
        {withResults.map((t) => <Chip key={t.id} label={t.name} on={picked.includes(t.id)} onPress={() => toggle(t.id)} />)}
      </View>
      <Choice label="Span" options={SPANS} labels={SPAN_LABELS} value={span} onChange={setSpan} />
      <Body muted>One page: a small chart and the last three values per test, then your medications.</Body>
      <Text style={[styles.note, { color: p.muted }]}>Typed by the user. Not a medical record or advice.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
  note: { fontSize: 14, marginTop: space.s },
});
