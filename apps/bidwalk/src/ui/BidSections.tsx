import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  allowanceFraction, allowanceLabel, formatBidNumber, METHOD_LABELS, type Bid, type BidSummary,
} from '../domain/index.ts';
import { Gauge, RoomRing, StatusTag, FigureRow } from './display';
import { money } from './format';
import { fonts, space, tabular, useWalkTheme } from './theme';

/** The top of a bid: ring of priced rooms, serif title, the 36pt total, what is unpriced, and the allowance gauge. */
export function BidHeader({ bid, summary }: { bid: Bid; summary: BidSummary }) {
  const { p } = useWalkTheme();
  const unpriced = summary.roomCount - summary.pricedRooms;
  const total = money(summary.totals.total.amountMinor, bid.currency);
  const note = summary.roomCount === 0 ? 'No rooms yet' : unpriced === 0 ? 'Every room priced' : `${unpriced} ${unpriced === 1 ? 'room' : 'rooms'} still unpriced`;
  const clean = unpriced === 0 && summary.roomCount > 0;
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <RoomRing priced={summary.pricedRooms} total={summary.roomCount} size={76} />
        <View style={styles.flex}>
          <Text style={[styles.ref, tabular, { color: p.accent }]}>{formatBidNumber(bid.number)}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{bid.title}</Text>
          <StatusTag status={bid.status} />
        </View>
      </View>
      {bid.client || bid.address ? (
        <View style={styles.who}>
          <Icon name={bid.client ? 'person' : 'location'} size={16} color={p.muted} />
          <Text style={[styles.whoText, { color: p.muted }]}>{[bid.client, bid.address].filter(Boolean).join(' · ')}</Text>
        </View>
      ) : null}
      <Text style={[styles.totalLabel, { color: p.muted }]}>Bid total</Text>
      <Text accessibilityLabel={`Bid total ${total}`} style={[styles.total, tabular, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit>{total}</Text>
      <View style={styles.who}>
        <Icon name={clean ? 'done' : 'todo'} size={16} color={clean ? p.within : p.pending} weight="semibold" />
        <Text style={[styles.whoText, { color: p.ink }]}>{note}</Text>
      </View>
      {summary.allowances.state !== 'none' ? (
        <View style={styles.gauge}>
          <Text style={[styles.gaugeTitle, { color: p.ink }]}>Allowances</Text>
          <Gauge fraction={allowanceFraction(summary.allowances)} state={summary.allowances.state} label={allowanceLabel(summary.allowances, bid.currency)} />
        </View>
      ) : null}
    </View>
  );
}

/** Subtotal to total. Tap any figure to see its formula. Over-allowance selections are shown but not added. */
export function TotalsBlock({ bid, summary }: { bid: Bid; summary: BidSummary }) {
  const { p } = useWalkTheme();
  const over = summary.allowances.overageMinor;
  return (
    <View>
      {summary.totals.figures.map((f) => (
        <FigureRow key={f.label} figure={f} amount={money(f.amountMinor, bid.currency)} emphasis={f.label === 'Total'} />
      ))}
      {over > 0 ? (
        <View style={styles.overRow} accessible accessibilityLabel={`Selections over allowance by ${money(over, bid.currency)}, not included in the total`}>
          <Icon name="warning" size={16} color={p.over} weight="semibold" />
          <Text style={[styles.overText, { color: p.over }]}>{`Selections over allowance by ${money(over, bid.currency)}`}</Text>
          <Text style={[styles.overNote, { color: p.muted }]}>Not in the total.</Text>
        </View>
      ) : null}
    </View>
  );
}

/** The records for the bid's status: presented date, acceptance, decline and void, each in words. */
export function RecordCard({ bid }: { bid: Bid }) {
  const { p } = useWalkTheme();
  const rows: { icon: 'soon' | 'ok' | 'refuse' | 'void'; title: string; body: string }[] = [];
  if (bid.presentedOn) rows.push({ icon: 'soon', title: `Presented ${bid.presentedOn}`, body: '' });
  if (bid.acceptance) {
    const a = bid.acceptance;
    rows.push({ icon: 'ok', title: `Accepted by ${a.name}`, body: `${a.acceptedOn} · ${METHOD_LABELS[a.method]}${a.note ? `\n${a.note}` : ''}\nAcceptance record — not an electronic signature` });
  }
  if (bid.declined) rows.push({ icon: 'refuse', title: `Declined ${bid.declined.declinedOn}`, body: bid.declined.note });
  if (bid.voided) rows.push({ icon: 'void', title: `Void ${bid.voided.voidedOn}`, body: bid.voided.reason });
  if (rows.length === 0) return null;
  return (
    <View style={[styles.record, { backgroundColor: p.panel, borderColor: p.rule }]}>
      {rows.map((r) => (
        <View key={r.title} style={styles.recordRow} accessible accessibilityLabel={`${r.title}. ${r.body}`}>
          <Icon name={r.icon} size={20} color={p.accent} weight="semibold" />
          <View style={styles.flex}>
            <Text style={[styles.recordTitle, { color: p.ink }]}>{r.title}</Text>
            {r.body ? <Text style={[styles.recordBody, { color: p.muted }]}>{r.body}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space.xs },
  header: { marginBottom: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  ref: { fontFamily: fonts.label, fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  title: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 33, fontWeight: '700' },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.s },
  whoText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  totalLabel: { fontFamily: fonts.label, fontSize: 13, fontWeight: '600', letterSpacing: 1, marginTop: space.l, textTransform: 'uppercase' },
  total: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 44, fontWeight: '700' },
  gauge: { marginTop: space.l },
  gaugeTitle: { fontFamily: fonts.label, fontSize: 15, fontWeight: '600', marginBottom: space.s },
  overRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.s, paddingVertical: space.m },
  overText: { fontFamily: fonts.label, fontSize: 15, fontWeight: '600' },
  overNote: { fontFamily: fonts.body, fontSize: 13 },
  record: { borderWidth: 1, borderRadius: 14, padding: space.l, gap: space.m, marginBottom: space.m },
  recordRow: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start' },
  recordTitle: { fontFamily: fonts.label, fontSize: 16, fontWeight: '600' },
  recordBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
});
