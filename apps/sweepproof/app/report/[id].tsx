import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { dateKey, fromDateKey, monthRange, summarizeSite } from '../../src/domain/index.ts';
import { emailTo, textTo } from '../../src/services/contact';
import { reportText, shareReportPdf } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Button, Choice } from '../../src/ui/controls';
import { DateField } from '../../src/ui/pickers';
import { formatMinutes } from '../../src/ui/format';
import { Banner, EmptyState, Panel, Screen, ScreenTitle, SectionLabel } from '../../src/ui/layout';
import { fonts, space, tabular, useSweepTheme } from '../../src/ui/theme';
import { useRunner } from '../../src/ui/useRunner';

type Range = 'month' | 'last' | 'custom';
const RANGE_LABEL: Readonly<Record<Range, string>> = { month: 'This month', last: 'Last month', custom: 'Choose dates' };

function Stat({ label, value }: { label: string; value: string }) {
  const { p } = useSweepTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.stat, { backgroundColor: p.well }]}>
      <Text style={[styles.statValue, tabular, { color: p.ink }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: p.muted }]}>{label}</Text>
    </View>
  );
}

export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sites, visits, prefs, today } = useRecords();
  const site = sites.find((s) => s.id === id);
  const [range, setRange] = useState<Range>('month');
  const [custom, setCustom] = useState(() => monthRange(today));
  const { message, setMessage, busy, run } = useRunner();

  const dates = useMemo(() => {
    if (range === 'month') return monthRange(today);
    if (range === 'last') {
      const d = fromDateKey(monthRange(today).from);
      d.setDate(0);
      return monthRange(dateKey(d));
    }
    return custom;
  }, [range, custom, today]);
  const invalid = dates.from > dates.to;
  const summary = useMemo(
    () => (site && !invalid ? summarizeSite(site, visits, dates.from, dates.to, today, Date.now()) : null),
    [site, visits, dates, today, invalid],
  );

  if (!site) return <Screen><EmptyState icon="document" title="This site was removed" /></Screen>;
  const businessName = prefs.businessName;
  const sharePdf = () => void run(async () => {
    if (!summary) throw new RangeError('Choose a start date that is not after the end date.');
    await shareReportPdf(summary, businessName, prefs.businessContact);
    return null;
  });
  const sendText = () => void run(async () => {
    if (!summary) throw new RangeError('Choose a start date that is not after the end date.');
    await textTo(site.contactPhone, reportText(summary, businessName));
    return null;
  });
  const sendEmail = () => void run(async () => {
    if (!summary) throw new RangeError('Choose a start date that is not after the end date.');
    await emailTo(site.contactEmail, `${site.name} cleaning report`, reportText(summary, businessName));
    return null;
  });

  return (
    <Screen footer={<Button label="Share PDF" icon="share" accessibilityLabel="Share the report as a PDF" onPress={sharePdf} disabled={busy || !summary} />}>
      <ScreenTitle icon="document" title={site.name} />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Choice<Range> label="Period" options={['month', 'last', 'custom']} value={range} onChange={setRange} labels={RANGE_LABEL} />
      {range === 'custom' ? (
        <>
          <DateField label="From" value={custom.from} onChange={(from) => setCustom((c) => ({ ...c, from }))} />
          <DateField label="To" value={custom.to} onChange={(to) => setCustom((c) => ({ ...c, to }))} />
        </>
      ) : null}
      {invalid ? <Banner tone="error" text="The start date is after the end date." /> : null}
      {summary ? (
        <>
          <SectionLabel icon="chart">Summary</SectionLabel>
          <Panel>
            <View style={styles.grid}>
              <Stat label="Expected days" value={String(summary.expectedDays)} />
              <Stat label="Visits" value={String(summary.visitCount)} />
              <Stat label="Missed" value={String(summary.missedDates.length)} />
              <Stat label="Issues" value={String(summary.issueCount)} />
              <Stat label="Skipped" value={String(summary.skippedCount)} />
              <Stat label="Time on site" value={formatMinutes(summary.totalMinutes)} />
            </View>
          </Panel>
          <View style={styles.row}>
            <View style={styles.grow}><Button kind="quiet" label="Text" icon="message" accessibilityLabel={`Text the summary to ${site.contactName || 'the contact'}`} onPress={sendText} disabled={busy || !site.contactPhone} /></View>
            <View style={styles.grow}><Button kind="quiet" label="Email" icon="share" accessibilityLabel={`Email the summary to ${site.contactName || 'the contact'}`} onPress={sendEmail} disabled={busy || !site.contactEmail} /></View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  stat: { flexGrow: 1, flexBasis: '30%', minWidth: 96, borderRadius: 10, padding: space.m },
  statValue: { fontFamily: fonts.heading, fontSize: 22, fontWeight: '700' },
  statLabel: { fontFamily: fonts.body, fontSize: 13 },
  row: { flexDirection: 'row', gap: space.s },
  grow: { flex: 1 },
});
