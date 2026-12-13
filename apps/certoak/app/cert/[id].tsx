import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  CATEGORY_CODES, CATEGORY_LABELS, categoryTotals, creditsText, cycleProgress, daysBetween, cycleYears, cyclesFor, describeDaysLeft, describeFee,
  describeGauge, describePace, ENTRY_STATUS_LABELS, evidenceGaps, formatCredits, formatMoney, inCycle, sortEntries, type CreditEntry, type Cycle,
} from '../../src/domain/certs';
import { spokenDate, spokenRange } from '../../src/domain/display';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, CycleGauge, EmptyState, IconButton, PanelHeader, Readout, Screen, SectionLabel, StatusTag } from '../../src/ui/components';
import { fonts, MIN_TARGET, space, statusColor, tabular, useOakTheme } from '../../src/ui/theme';

function cycleLabel(c: Cycle): string {
  return `${c.start.slice(0, 4)}–${c.end.slice(0, 4)}${c.closedOn ? ' · archived' : ' · current'}`;
}

function LedgerRow({ entry, cycle, onPress }: { entry: CreditEntry; cycle: Cycle; onPress: () => void }) {
  const { p } = useOakTheme();
  const outside = !inCycle(cycle, entry.date);
  const meta = [CATEGORY_CODES[entry.category], ENTRY_STATUS_LABELS[entry.status], entry.evidence ? 'Evidence noted' : 'No evidence noted'];
  const spoken = `${spokenDate(entry.date)}. ${entry.title}${entry.provider ? `, ${entry.provider}` : ''}. ${creditsText(entry.quarters)} credits. ${ENTRY_STATUS_LABELS[entry.status]}. ${entry.evidence ? `Evidence: ${entry.evidence}` : 'No evidence noted'}.${outside ? ' Outside cycle dates, not counted.' : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint="Edit this entry"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <Text style={[styles.cDate, tabular, { color: p.muted }]}>{entry.date}</Text>
      <View style={styles.cActivity}>
        <Text style={[styles.activity, { color: p.ink }]}>{entry.title}</Text>
        {entry.provider ? <Text style={[styles.provider, { color: p.muted }]}>{entry.provider}</Text> : null}
        <View style={styles.metaRow}>
          <Icon name={entry.evidence ? 'attach' : 'warning'} size={13} color={entry.status === 'submitted' ? p.signal : p.muted} />
          <Text style={[styles.meta, { color: entry.status === 'submitted' ? p.signal : p.muted }]}>{meta.join(' · ')}</Text>
        </View>
        {outside ? <Text style={[styles.meta, { color: p.behind }]}>Outside cycle dates — not counted</Text> : null}
      </View>
      <Text style={[styles.cCredits, tabular, { color: outside ? p.muted : p.ink, textDecorationLine: outside ? 'line-through' : 'none' }]}>
        {formatCredits(entry.quarters)}
      </Text>
      <Icon name="chevronRight" size={14} color={p.muted} weight="semibold" style={styles.rowChevron} />
    </Pressable>
  );
}

export default function CertDetail() {
  const { p } = useOakTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { certs, cycles, entries, today } = useRecords();
  const cert = certs.find((c) => c.id === id);
  const own = cert ? cyclesFor(cert.id, cycles) : [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cycle = own.find((c) => c.id === selectedId) ?? own.find((c) => c.closedOn === null) ?? own[0];

  if (!cert || !cycle) {
    return (
      <Screen>
        <Body>This certification is no longer in your records.</Body>
        <Button kind="quiet" icon="chevronLeft" label="Back" accessibilityLabel="Back to all certifications" onPress={() => router.back()} />
      </Screen>
    );
  }

  const progress = cycleProgress(cycle, entries, today);
  const ledger = sortEntries(entries.filter((e) => e.cycleId === cycle.id));
  const mix = categoryTotals(cycle, entries);
  const gaps = evidenceGaps(cycle, entries);
  const years = cert.annualMinQuarters !== null ? cycleYears(cycle, entries, cert.annualMinQuarters, today) : [];
  const archived = cycle.closedOn !== null;
  const c = statusColor(p, progress.status);
  const req = cycle.requiredQuarters;
  const fee = describeFee(cert.feeDue ? daysBetween(today, cert.feeDue) : null);
  const reference = [cert.issuer.toUpperCase(), cert.credentialId ? `ID ${cert.credentialId}` : ''].filter(Boolean).join(' · ');

  const footer = archived
    ? <Button kind="quiet" icon="today" label="Current cycle" accessibilityLabel="Show current cycle" onPress={() => setSelectedId(null)} />
    : <Button icon="add" label="Log credits" onPress={() => router.push({ pathname: '/entry-form', params: { certId: cert.id } })} />;

  return (
    <Screen footer={footer}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => (
          <IconButton icon="edit" well={false} label={`Edit ${cert.name}`} onPress={() => router.push({ pathname: '/cert-form', params: { id: cert.id } })} />
        ),
      }} />
      <PanelHeader icon="certificate" reference={reference} title={cert.name} note={cert.notes || undefined} />

      {own.length > 1 ? (
        <View style={styles.cycles} accessibilityRole="radiogroup" accessibilityLabel="Cycle">
          {own.map((y) => {
            const on = y.id === cycle.id;
            return (
              <Pressable key={y.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setSelectedId(y.id)}
                accessibilityLabel={`${spokenRange(y.start, y.end)}, ${y.closedOn ? 'archived' : 'current'}`}
                style={[styles.cycleChip, { borderColor: on ? p.ink : p.rule, backgroundColor: on ? p.ink : p.panel }]}>
                <Text style={[styles.cycleChipText, tabular, { color: on ? p.canvas : p.ink }]}>{cycleLabel(y)}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {archived ? <Banner text={`Archived cycle, closed ${cycle.closedOn}. Entries are kept.`} /> : null}

      <View style={[styles.instrument, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={styles.instrumentTop}>
          <Text accessibilityLabel={`Cycle ${spokenRange(cycle.start, cycle.end)}`} style={[styles.cycleDates, tabular, { color: p.muted }]}>{cycle.start} – {cycle.end}</Text>
          <StatusTag status={progress.status} />
        </View>
        <View style={styles.gaugeWrap}>
          <CycleGauge
            size={220}
            creditFraction={progress.creditFraction}
            timeFraction={progress.timeFraction}
            status={progress.status}
            center={req === null ? formatCredits(progress.loggedQuarters) : `${Math.round((progress.creditFraction ?? 0) * 100)}%`}
            centerLabel={req === null ? 'CREDITS LOGGED' : 'OF TARGET LOGGED'}
            description={describeGauge(progress)}
          />
          <Text style={[styles.legend, { color: p.muted }]}>
            Ticks = credits logged. Needle = {Math.round(progress.timeFraction * 100)}% of cycle elapsed.
          </Text>
        </View>
        <View style={styles.readouts}>
          <Readout label="Logged" value={formatCredits(progress.loggedQuarters)} unit="credits" />
          <Readout label="Required" value={req === null ? '—' : formatCredits(req)} unit={req === null ? 'not set' : 'your entry'} />
          <Readout label="Remaining" value={progress.remainingQuarters === null ? '—' : formatCredits(progress.remainingQuarters)} unit="credits" />
        </View>
        <View style={styles.readouts}>
          <Readout label="Days left" value={String(Math.max(0, progress.daysLeft))} unit={describeDaysLeft(progress.daysLeft)} color={progress.daysLeft < 0 ? p.ended : undefined} />
          <Readout label="Pace" value={progress.paceQuartersPerMonth === null ? '—' : formatCredits(progress.paceQuartersPerMonth)} unit="credits / month" color={c} />
          <Readout label="Submitted" value={formatCredits(progress.submittedQuarters)} unit="owner-marked" />
        </View>
        <Text style={[styles.paceLine, { color: c }]}>{describePace(progress)}</Text>
      </View>

      {!archived ? (
        <Button kind="quiet" icon="calendar" label="Next cycle" accessibilityLabel="Start next cycle" hint="Archives this cycle with all its entries and opens a new one"
          onPress={() => router.push({ pathname: '/cycle-form', params: { certId: cert.id } })} />
      ) : null}

      {mix.length > 1 ? (
        <>
          <SectionLabel icon="tag">By category</SectionLabel>
          {mix.map(({ category, quarters }) => {
            const pct = Math.round(quarters / progress.loggedQuarters * 100);
            return (
              <View key={category} accessible accessibilityLabel={`${CATEGORY_LABELS[category]}: ${creditsText(quarters)} credits, ${pct} percent of logged`}
                style={[styles.catRow, { borderBottomColor: p.rule }]}>
                <Text style={[styles.catCode, { color: p.muted }]}>{CATEGORY_CODES[category]}</Text>
                <Text style={[styles.catLabel, { color: p.ink }]}>{CATEGORY_LABELS[category]}</Text>
                <View style={[styles.catTrack, { backgroundColor: p.well }]}>
                  <View style={[styles.catFill, { width: `${pct}%`, backgroundColor: p.signal }]} />
                </View>
                <Text style={[styles.catFigure, tabular, { color: p.ink }]}>{formatCredits(quarters)}</Text>
              </View>
            );
          })}
        </>
      ) : null}

      {years.length > 0 && cert.annualMinQuarters !== null ? (
        <>
          <SectionLabel icon="gauge">{`Annual minimum · ${formatCredits(cert.annualMinQuarters)}`}</SectionLabel>
          {years.map((y) => (
            <View key={y.index} style={[styles.yearRow, { borderBottomColor: p.rule }]} accessible
              accessibilityLabel={`Cycle year ${y.index}, ${spokenRange(y.start, y.end)}: ${creditsText(y.loggedQuarters)} credits logged. ${y.met ? 'Minimum met in your log' : 'Below minimum in your log'}${y.current ? ', current year' : ''}.`}>
              <Text style={[styles.yearIdx, tabular, { color: p.muted }]}>Y{y.index}</Text>
              <Text style={[styles.yearDates, tabular, { color: p.ink }]}>{y.start} – {y.end}{y.current ? ' · now' : ''}</Text>
              <Text style={[styles.yearVal, tabular, { color: y.met ? p.complete : p.ink }]}>{formatCredits(y.loggedQuarters)}</Text>
              <View style={styles.yearMet}>
                <Icon name={y.met ? 'ok' : 'soon'} size={14} color={y.met ? p.complete : p.muted} weight="semibold" />
                <Text style={[styles.yearMetText, { color: y.met ? p.complete : p.muted }]}>{y.met ? 'MET' : 'BELOW'}</Text>
              </View>
            </View>
          ))}
        </>
      ) : null}

      {fee ? (
        <Text style={[styles.fee, tabular, { color: p.muted }]}>
          {fee} · {cert.feeDue}{cert.feeMinor !== null ? ` · ${formatMoney(cert.feeMinor)}` : ''}
        </Text>
      ) : null}

      <SectionLabel icon="document" right={<Text style={[styles.count, tabular, { color: p.muted }]}>{ledger.length} {ledger.length === 1 ? 'entry' : 'entries'}</Text>}>Evidence ledger</SectionLabel>
      {ledger.length === 0 ? (
        <EmptyState icon="document" title="No credits logged yet." />
      ) : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          <View style={[styles.thead, { backgroundColor: p.well }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={[styles.th, styles.cDate, { color: p.muted }]}>DATE</Text>
            <Text style={[styles.th, styles.cActivity, { color: p.muted }]}>ACTIVITY · EVIDENCE</Text>
            <Text style={[styles.th, styles.cCreditsHead, { color: p.muted }]}>CREDITS</Text>
          </View>
          {ledger.map((e) => (
            <LedgerRow key={e.id} entry={e} cycle={cycle}
              onPress={() => router.push({ pathname: '/entry-form', params: { certId: cert.id, id: e.id } })} />
          ))}
          <View style={[styles.tfoot, { backgroundColor: p.well }]}>
            <Text style={[styles.th, { color: p.muted, flex: 1 }]}>COUNTED IN CYCLE</Text>
            <Text style={[styles.total, tabular, { color: p.ink }]}>{formatCredits(progress.loggedQuarters)}</Text>
          </View>
          <View style={[styles.gapRow, { backgroundColor: p.panel }]} accessible
            accessibilityLabel={gaps.count > 0
              ? `${gaps.count} counted ${gaps.count === 1 ? 'entry has' : 'entries have'} no evidence noted, ${creditsText(gaps.quarters)} credits`
              : 'Evidence noted for all counted entries'}>
            {gaps.count > 0 ? (
              <>
                <Icon name="warning" size={14} color={p.muted} />
                <Text style={[styles.gapText, { color: p.muted }]}>{`${gaps.count} without evidence · ${formatCredits(gaps.quarters)} credits`}</Text>
              </>
            ) : (
              <>
                <Icon name="attach" size={14} color={p.muted} />
                <Text style={[styles.gapText, { color: p.muted }]}>Evidence noted for all counted entries</Text>
              </>
            )}
          </View>
        </View>
      )}
      <Body muted>Statuses are your own notes. CertOak never contacts issuers.</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cycles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
  cycleChip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 3 },
  cycleChipText: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '600' },
  instrument: { borderWidth: 1, borderRadius: 4, padding: space.l, marginBottom: space.s },
  instrumentTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  cycleDates: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '600' },
  gaugeWrap: { alignItems: 'center', marginVertical: space.l },
  legend: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: space.s, maxWidth: 300 },
  readouts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.s },
  paceLine: { fontFamily: fonts.figure, fontSize: 16, fontWeight: '700', marginTop: space.m, fontVariant: ['tabular-nums'] },
  yearRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: MIN_TARGET, borderBottomWidth: StyleSheet.hairlineWidth },
  yearIdx: { fontFamily: fonts.display, fontSize: 14, fontWeight: '700', width: 28 },
  yearDates: { fontFamily: fonts.figure, fontSize: 14, flex: 1 },
  yearVal: { fontFamily: fonts.figure, fontSize: 16, fontWeight: '700', minWidth: 64, textAlign: 'right' },
  yearMet: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3, width: 72 },
  yearMetText: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  rowChevron: { alignSelf: 'center' },
  fee: { fontFamily: fonts.figure, fontSize: 15, marginTop: space.l },
  count: { fontFamily: fonts.figure, fontSize: 14 },
  table: { borderWidth: 1, borderRadius: 3, overflow: 'hidden', marginBottom: space.l },
  thead: { flexDirection: 'row', paddingHorizontal: space.m, paddingVertical: space.s, gap: space.s },
  th: { fontFamily: fonts.display, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: space.m, paddingVertical: space.m, gap: space.s, minHeight: MIN_TARGET + 12, borderBottomWidth: StyleSheet.hairlineWidth },
  cDate: { fontFamily: fonts.figure, fontSize: 14, width: 88 },
  cActivity: { flex: 1 },
  cCredits: { fontFamily: fonts.figure, fontSize: 17, fontWeight: '700', minWidth: 60, textAlign: 'right' },
  cCreditsHead: { minWidth: 60, textAlign: 'right' },
  activity: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  provider: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  meta: { fontFamily: fonts.display, fontSize: 13, fontWeight: '600', letterSpacing: 0.4, flexShrink: 1 },
  tfoot: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m, paddingVertical: space.m },
  total: { fontFamily: fonts.figure, fontSize: 18, fontWeight: '800' },
  gapRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.m, paddingVertical: space.m },
  gapText: { fontFamily: fonts.display, fontSize: 13, fontWeight: '600' },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: MIN_TARGET, borderBottomWidth: StyleSheet.hairlineWidth },
  catCode: { fontFamily: fonts.display, fontSize: 14, fontWeight: '700', width: 40 },
  catLabel: { fontFamily: fonts.body, fontSize: 15, flex: 1 },
  catTrack: { width: 96, height: 6, borderRadius: 3, overflow: 'hidden' },
  catFill: { height: 6, borderRadius: 3 },
  catFigure: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '700', minWidth: 56, textAlign: 'right' },
});
