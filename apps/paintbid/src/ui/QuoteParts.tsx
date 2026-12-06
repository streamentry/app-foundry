import { Linking, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import {
  areaText, METHOD_LABELS, quoteLabel, quotePaintableH, quoteTotals, type DecimalSep, type Quote,
} from '../domain/index.ts';
import { Button, IconButton, StatusChip } from './components';
import { money } from './format';
import { RoomPictogram } from './RoomPictogram';
import { fonts, space, tabular, useBidTheme } from './theme';

/** Customer, status, number and the paintable-area anchor. */
export function QuoteHeader({ quote, sep }: { quote: Quote; sep: DecimalSep }) {
  const { p } = useBidTheme();
  const editable = quote.status === 'draft';
  return (
    <View style={styles.header}>
      <View style={styles.top}>
        <RoomPictogram walls ceiling={quote.rooms.length > 0} size={72} />
        <View style={styles.flex}>
          <Text style={[styles.ref, tabular, { color: p.muted }]}>{quoteLabel(quote)}</Text>
          <Text accessibilityRole="header" style={[styles.name, { color: p.ink }]}>{quote.customerName}</Text>
          <StatusChip status={quote.status} />
        </View>
        {editable ? <IconButton icon="edit" label="Edit quote details" onPress={() => router.push({ pathname: '/quote-form', params: { id: quote.id } })} /> : null}
      </View>
      <View accessible accessibilityLabel={`Total paintable area ${areaText(quotePaintableH(quote), quote.unit, sep)}, ${quote.rooms.length} rooms`} style={[styles.area, { backgroundColor: p.well }]}>
        <Text style={[styles.areaLabel, { color: p.muted }]}>PAINTABLE AREA</Text>
        <Text style={[styles.areaFigure, tabular, { color: p.ink }]}>{areaText(quotePaintableH(quote), quote.unit, sep)}</Text>
      </View>
      {quote.phone ? (
        <View style={styles.contact}>
          <Icon name="call" size={18} color={p.muted} />
          <Text style={[styles.contactText, { color: p.ink }]}>{quote.phone}</Text>
          <IconButton icon="call" well={false} label={`Call ${quote.customerName}`} onPress={() => void Linking.openURL(`tel:${quote.phone.replace(/[^\d+]/g, '')}`)} />
        </View>
      ) : null}
      {quote.address ? (
        <View style={styles.contact}>
          <Icon name="location" size={18} color={p.muted} />
          <Text style={[styles.contactText, { color: p.ink }]}>{quote.address}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** The painter's record of how the quote ended: accepted, declined or void. */
export function RecordCard({ quote }: { quote: Quote }) {
  const { p } = useBidTheme();
  const lines: string[] = [];
  if (quote.sentOn) lines.push(`Sent ${quote.sentOn}`);
  if (quote.acceptance) {
    const a = quote.acceptance;
    lines.push(`Accepted by ${a.name}, ${a.acceptedOn}, ${METHOD_LABELS[a.method]}`);
    if (a.note) lines.push(a.note);
  }
  if (quote.decline) lines.push(`Declined ${quote.decline.declinedOn}${quote.decline.note ? `: ${quote.decline.note}` : ''}`);
  if (quote.voided) lines.push(`Void ${quote.voided.voidedOn}: ${quote.voided.reason}`);
  if (lines.length === 0) return null;
  return (
    <View style={[styles.record, { backgroundColor: p.panel, borderColor: p.rule }]}>
      {quote.acceptance ? <Text style={[styles.recordTitle, { color: p.accepted }]}>Acceptance record — not an electronic signature</Text> : null}
      {lines.map((l) => <Text key={l} style={[styles.recordLine, { color: p.ink }]}>{l}</Text>)}
    </View>
  );
}

/** Pinned bar: the total, a breakdown key, and the one dominant action for this status. */
export function TotalsBar({ quote, action }: { quote: Quote; action: { label: string; icon: 'add' | 'save' | 'share' | 'card'; onPress: () => void } | null }) {
  const { p } = useBidTheme();
  const t = quoteTotals(quote);
  const total = money(t.totalMinor, quote.currency);
  return (
    <View>
      <View style={styles.totalRow}>
        <View style={styles.flex}>
          <Text style={[styles.totalLabel, { color: p.muted }]}>TOTAL</Text>
          <Text accessibilityLabel={`Total ${total}`} style={[styles.total, tabular, { color: p.ink }]}>{total}</Text>
        </View>
        <IconButton icon="info" label="Show breakdown" hint="Opens every figure with its formula" onPress={() => router.push({ pathname: '/breakdown', params: { id: quote.id } })} />
      </View>
      {action ? <Button label={action.label} icon={action.icon} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { marginBottom: space.s },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  ref: { fontFamily: fonts.body, fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  name: { fontFamily: fonts.heading, fontSize: 24, fontWeight: '800', marginBottom: space.xs },
  area: { borderRadius: 14, padding: space.l, marginTop: space.l },
  areaLabel: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  areaFigure: { fontFamily: fonts.heading, fontSize: 28, fontWeight: '700' },
  contact: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 44 },
  contactText: { flex: 1, fontFamily: fonts.body, fontSize: 16 },
  record: { borderWidth: 1, borderRadius: 14, padding: space.m, marginTop: space.l, gap: space.xs },
  recordTitle: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '800' },
  recordLine: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  totalLabel: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  total: { fontFamily: fonts.heading, fontSize: 34, fontWeight: '600' },
});
