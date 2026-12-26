import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import {
  amountsOf, formatEntryRef, formatRateDisplay, isDateLocked, KIND_LABELS, TAX_MODE_LABELS, taxFormula,
} from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Body, Button, Row, Screen } from '../../src/ui/components';
import { DetailRow } from '../../src/ui/DetailRows';
import { longDate, money } from '../../src/ui/format';
import { EntryChip } from '../../src/ui/status';
import { microLabel, mono, space, useLedgerTheme } from '../../src/ui/theme';

/** One line of the tape in full: the amounts with their working, status, and what can still be done to it. */
export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, sep } = useApp();
  const { p } = useLedgerTheme();
  const entry = records.entries.find((e) => e.id === id);
  if (!entry) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const currency = records.settings.currency;
  const a = amountsOf(entry);
  const locked = isDateLocked(entry.date, records.settings.fiscalStartMonth, records.quarterEvents);
  const original = entry.adjustsId ? records.entries.find((e) => e.id === entry.adjustsId) : undefined;
  const adjusters = records.entries.filter((e) => e.adjustsId === entry.id);
  const category = records.categories.find((c) => c.id === entry.categoryId)?.name ?? '';
  const sign = entry.kind === 'income' ? 1 : -1;
  const open = entry.status === 'active' && !locked;

  const primary = open ? (
    <>
      <Button icon="edit" label="Edit" accessibilityLabel="Edit this entry" onPress={() => router.push({ pathname: '/entry-form', params: { id: entry.id } })} />
      <Button kind="danger" icon="void" label="Void" accessibilityLabel="Void this entry" onPress={() => router.push({ pathname: '/void-form', params: { id: entry.id } })} />
    </>
  ) : entry.status === 'active' ? (
    <Button icon="addCircle" label="Adjust" accessibilityLabel="Add an adjusting entry that corrects this one" onPress={() => router.push({ pathname: '/entry-form', params: { adjusts: entry.id } })} />
  ) : null;
  const footer = (
    <>
      {primary}
      <Button kind="quiet" icon="again" label="Repeat" accessibilityLabel="Add a new entry like this one, dated today" onPress={() => router.push({ pathname: '/entry-form', params: { repeat: entry.id } })} />
    </>
  );

  return (
    <Screen footer={footer}>
      <View style={styles.head}>
        <Text style={[microLabel, { color: p.muted }]}>{`${formatEntryRef(entry.number)} · ${KIND_LABELS[entry.kind]}`}</Text>
        <EntryChip status={entry.status} />
      </View>
      <Text accessibilityRole="header" style={[styles.desc, { color: p.ink }]}>{entry.description}</Text>
      <Text style={[mono, styles.gross, { color: entry.status === 'void' ? p.void : sign > 0 ? p.income : p.expense }, entry.status === 'void' ? styles.strike : null]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        {money(sign * a.grossMinor, currency)}
      </Text>
      {locked && entry.status === 'active' ? <Body muted>This entry is in a closed quarter. To correct it, add an adjusting entry dated in an open quarter.</Body> : null}
      <DetailRow label="Date" value={longDate(entry.date)} />
      <DetailRow label="Category" value={category} />
      <DetailRow label="Net" value={money(a.netMinor, currency)} numeric />
      <DetailRow label="Tax" value={`${money(a.taxMinor, currency)} at ${formatRateDisplay(entry.taxBps, sep)}`} numeric />
      <DetailRow label="Gross" value={money(a.grossMinor, currency)} numeric />
      <DetailRow label="Amount type" value={entry.taxBps === 0 ? 'No tax' : TAX_MODE_LABELS[entry.taxMode]} />
      <DetailRow label="Working" value={taxFormula(entry)} numeric />
      {entry.method ? <DetailRow label="Payment method" value={entry.method} /> : null}
      {entry.note ? <DetailRow label="Note" value={entry.note} /> : null}
      {entry.voided ? <DetailRow label="Void reason" value={`${entry.voided.reason} (${entry.voided.on})`} /> : null}
      {original ? <Row icon="history" title={`Adjusts ${formatEntryRef(original.number)}`} subtitle={original.description} onPress={() => router.push(`/entry/${original.id}`)} /> : null}
      {adjusters.map((e) => <Row key={e.id} icon="history" title={`Adjusted by ${formatEntryRef(e.number)}`} subtitle={e.description} onPress={() => router.push(`/entry/${e.id}`)} />)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, marginBottom: space.s },
  desc: { fontSize: 22, fontWeight: '700', marginBottom: space.s },
  gross: { fontSize: 34, lineHeight: 40, fontWeight: '700', marginBottom: space.m, textAlign: 'auto' },
  strike: { textDecorationLine: 'line-through' },
});
