import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Settings } from '../domain/model';
import type { JobSummary } from '../domain/summary';
import { useRecords } from '../state/AppState';
import { shareEstimatePdf } from '../services/report';
import { Banner, Body, Button, SectionLabel } from './components';
import { EstimateSummary, LineRow } from './estimateParts';
import { hapticSuccess } from './haptics';
import { fonts, RADIUS, space, usePitchTheme } from './theme';

function NoPrices() {
  const { p } = usePitchTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>Add prices in your price list</Text>
      <Body muted>
        Estimate lines are copied from your own price list, with quantities filled in from the measurements. PitchSquare ships no
        supplier prices.
      </Body>
      <Button label="Open price list" onPress={() => router.push('/prices')} />
    </View>
  );
}

/** The Estimate segment: lines from the price list, ruled totals and the PDF share action. */
export function EstimateTab({ summary, settings }: { summary: JobSummary; settings: Settings }) {
  const { priceItems } = useRecords();
  const { p } = usePitchTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { job, estimate } = summary;

  const sharePdf = async () => {
    setBusy(true);
    setError(null);
    try {
      await shareEstimatePdf(summary, settings);
      hapticSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The estimate PDF could not be made.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <SectionLabel>Estimate lines</SectionLabel>
      {estimate.lines.length === 0 && priceItems.length === 0 ? <NoPrices /> : null}
      {estimate.lines.length === 0 && priceItems.length > 0 ? <Body muted>No lines yet. Add a line from your price list.</Body> : null}
      {estimate.lines.length > 0 ? (
        <View style={[styles.list, { borderColor: p.rule }]}>
          {estimate.lines.map((r) => (
            <LineRow key={r.line.id} result={r} symbol={settings.currency}
              onPress={() => router.push({ pathname: '/line-form', params: { jobId: job.id, id: r.line.id } })} />
          ))}
        </View>
      ) : null}
      <Button label="Add a line" onPress={() => router.push({ pathname: '/line-form', params: { jobId: job.id } })} />
      {estimate.lines.length > 0 || summary.roof.planeCount > 0 ? <EstimateSummary job={job} estimate={estimate} symbol={settings.currency} /> : null}

      <SectionLabel>Estimate PDF</SectionLabel>
      <Body muted>
        {`Makes a PDF for the client with the measurements, the lines and an "Estimate, not an invoice" footer. It is valid for ${job.validDays} days from the job date.`}
      </Body>
      <Button label={busy ? 'Making the PDF…' : 'Share estimate PDF'} onPress={sharePdf} disabled={busy || estimate.lines.length === 0}
        hint="Opens the share sheet with a PDF of this estimate" />
      {estimate.lines.length === 0 ? <Body muted>Add at least one estimate line to share a PDF.</Body> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  emptyTitle: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700', marginBottom: space.xs },
  list: { borderWidth: 1, borderRadius: RADIUS, overflow: 'hidden' },
});
