import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { closeQuarterRecord } from '../src/data/repository';
import {
  categoryTotals, isQuarterStart, KIND_LABELS, LEAN_WORDS, positionLean, quarterEnd, quarterLabel, quarterStatus, quarterTotals, shiftQuarter, yearCells,
} from '../src/domain/index.ts';
import { shareQuarterPdf } from '../src/services/report';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, IconButton, Row, Screen, SectionLabel } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { DetailRow } from '../src/ui/DetailRows';
import { longDate, money, plural } from '../src/ui/format';
import { QuarterChip } from '../src/ui/status';
import { space, useLedgerTheme } from '../src/ui/theme';
import { YearStrip } from '../src/ui/YearStrip';
import { useRunner } from '../src/ui/useRunner';

/** One quarter: the totals as a printout, the history of closing and reopening, the PDF, and Close or Reopen. */
export default function QuarterScreen() {
  const params = useLocalSearchParams<{ start?: string }>();
  const { records, today, currentStart, refresh } = useApp();
  const { p } = useLedgerTheme();
  const { message, setMessage, busy, run } = useRunner();
  const fiscal = records.settings.fiscalStartMonth;
  const start = params.start && isQuarterStart(params.start, fiscal) ? params.start : currentStart;
  const end = quarterEnd(start);
  const label = quarterLabel(start, fiscal);
  const currency = records.settings.currency;
  const status = quarterStatus(records.quarterEvents, start);
  const t = quarterTotals(records.entries, start);
  const categories = categoryTotals(records.entries, records.categories, start);
  const events = records.quarterEvents.filter((e) => e.quarterStart === start);
  const ended = end < today;
  const go = (steps: number) => router.setParams({ start: shiftQuarter(start, steps) });

  const close = () => void run(async () => {
    if (!(await confirm(`Close ${label}?`, 'Its lines become read-only. Corrections go in as adjusting entries in an open quarter. You can reopen it with a reason.', 'Close quarter', false))) return null;
    await closeQuarterRecord(start, today);
    await refresh();
    return `${label} is closed.`;
  });
  const pdf = () => void run(async () => {
    await shareQuarterPdf({ entries: records.entries, categories: records.categories, settings: records.settings, start, label: `${label} summary` });
    return null;
  });

  return (
    <Screen footer={<QuarterActions status={status} ended={ended} busy={busy} onClose={close} onPdf={pdf} start={start} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <View style={styles.nav}>
        <IconButton icon="chevronLeft" label="Previous quarter" onPress={() => go(-1)} />
        <View style={styles.navText}>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{label}</Text>
          <Text style={{ color: p.muted }}>{`${longDate(start)} to ${longDate(end)}`}</Text>
        </View>
        <IconButton icon="chevronRight" label="Next quarter" onPress={() => go(1)} />
      </View>
      <QuarterChip status={status} />
      <YearStrip cells={yearCells(records.entries, start, fiscal)} selected={start} currency={currency} onSelect={(s) => router.setParams({ start: s })} />
      <SectionLabel icon="chart">Totals</SectionLabel>
      <DetailRow label="Income, net of tax" value={money(t.incomeNetMinor, currency)} numeric />
      <DetailRow label="Expenses, net of tax" value={money(-t.expenseNetMinor, currency)} numeric />
      <DetailRow label="Profit before tax" value={money(t.profitBeforeTaxMinor, currency)} numeric />
      <DetailRow label="Tax collected" value={money(t.taxCollectedMinor, currency)} numeric />
      <DetailRow label="Tax paid" value={money(-t.taxPaidMinor, currency)} numeric />
      <DetailRow label="Tax position" value={money(t.taxPositionMinor, currency)} numeric />
      <Body muted>{`${LEAN_WORDS[positionLean(t.taxPositionMinor)]}: collected minus paid, for your records. ${plural(t.activeCount, 'active entry', 'active entries')}${t.voidCount ? `, ${plural(t.voidCount, 'void entry', 'void entries')} left out` : ''}.`}</Body>
      {categories.length > 0 ? <SectionLabel icon="tag">By category</SectionLabel> : null}
      {categories.map((c) => (
        <View key={`${c.kind}-${c.categoryId}-${c.name}`} style={styles.categoryRow}>
          <Icon name={c.kind === 'income' ? 'addCircle' : 'coins'} size={18} color={c.kind === 'income' ? p.income : p.expense} />
          <View style={styles.categoryDetail}>
            <DetailRow label={`${KIND_LABELS[c.kind]}, ${c.name}`} value={money(c.kind === 'income' ? c.netMinor : -c.netMinor, currency)} numeric />
          </View>
        </View>
      ))}
      {events.length > 0 ? <SectionLabel icon="history">History</SectionLabel> : null}
      {events.map((e) => (
        <Row key={e.id} icon={e.kind === 'closed' ? 'locked' : 'undo'} title={e.kind === 'closed' ? `Closed ${e.on}` : `Reopened ${e.on}`} subtitle={e.reason || undefined} />
      ))}
      {status === 'open' && !ended ? (
        <View style={styles.note}><Icon name="clock" size={18} color={p.muted} /><Text style={{ color: p.muted, flex: 1 }}>This quarter can be closed after its last day.</Text></View>
      ) : null}
    </Screen>
  );
}

function QuarterActions({ status, ended, busy, onClose, onPdf, start }: {
  status: 'open' | 'closed'; ended: boolean; busy: boolean; onClose: () => void; onPdf: () => void; start: string;
}) {
  if (status === 'closed') {
    return (
      <>
        <Button icon="share" label="Share PDF" accessibilityLabel="Share the quarter summary as a PDF" onPress={onPdf} disabled={busy} />
        <Button kind="quiet" icon="undo" label="Reopen" accessibilityLabel="Reopen this quarter" onPress={() => router.push({ pathname: '/reopen-form', params: { start } })} disabled={busy} />
      </>
    );
  }
  return (
    <>
      {ended ? <Button icon="locked" label="Close quarter" accessibilityLabel="Close this quarter" onPress={onClose} disabled={busy} /> : null}
      <Button kind={ended ? 'quiet' : 'primary'} icon="share" label="Share PDF" accessibilityLabel="Share the quarter summary as a PDF" onPress={onPdf} disabled={busy} />
    </>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  navText: { flex: 1, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '700' },
  note: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.m },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  categoryDetail: { flex: 1 },
});
