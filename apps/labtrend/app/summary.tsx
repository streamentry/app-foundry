import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_SUMMARY_TESTS, SPANS, type Span } from '../src/domain/index.ts';
import { shareSummaryPdf } from '../src/services/report';
import { t } from '../src/i18n';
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
    return <Screen><EmptyState icon="document" title={t.noResultsToSummarise} /></Screen>;
  }
  const toggle = (id: string) => {
    if (!picked.includes(id) && picked.length >= MAX_SUMMARY_TESTS) {
      setMessage({ tone: 'info', text: t.onePageHolds(MAX_SUMMARY_TESTS) });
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
  const footer = <Button icon="share" label={t.sharePdf} accessibilityLabel={t.sharePdfSpoken} onPress={share} disabled={busy || picked.length === 0} />;
  return (
    <Screen footer={footer}>
      <ChartGlyph />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <SectionLabel icon="chart">{t.testsPicked(picked.length, MAX_SUMMARY_TESTS)}</SectionLabel>
      <View style={styles.chips} accessibilityRole="menu" accessibilityLabel={t.testsToInclude}>
        {withResults.map((x) => <Chip key={x.id} label={x.name} on={picked.includes(x.id)} onPress={() => toggle(x.id)} />)}
      </View>
      <Choice label={t.span} options={SPANS} labels={t.spanLabels} value={span} onChange={setSpan} />
      <Body muted>{t.onePageNote}</Body>
      <Text style={[styles.note, { color: p.muted }]}>{t.typedByUser}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
  note: { fontSize: 14, marginTop: space.s },
});
