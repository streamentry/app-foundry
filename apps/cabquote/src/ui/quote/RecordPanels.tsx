import { StyleSheet, Text, View } from 'react-native';
import { ACCEPT_LABELS, type Acceptance, type VoidRecord } from '../../domain/index.ts';
import { SectionLabel } from '../components';
import { RADIUS, space, tabular, useCabTheme } from '../theme';

/** What the customer told the business. The label says plainly that it is not an electronic signature. */
export function AcceptancePanel({ acceptance }: { acceptance: Acceptance }) {
  const { p } = useCabTheme();
  return (
    <View>
      <SectionLabel icon="done">Acceptance record</SectionLabel>
      <View accessible style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}
        accessibilityLabel={`Acceptance record, not an electronic signature. ${acceptance.name}, ${acceptance.date}, ${ACCEPT_LABELS[acceptance.method]}. ${acceptance.note}`}>
        <Text style={[styles.name, { color: p.ink }]}>{acceptance.name}</Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{`${acceptance.date} · ${ACCEPT_LABELS[acceptance.method]}`}</Text>
        {acceptance.note ? <Text style={[styles.note, { color: p.ink }]}>{acceptance.note}</Text> : null}
        <Text style={[styles.disclaimer, { color: p.muted }]}>Acceptance record — not an electronic signature</Text>
      </View>
    </View>
  );
}

export function VoidPanel({ voided, what }: { voided: VoidRecord; what: string }) {
  const { p } = useCabTheme();
  return (
    <View style={[styles.card, styles.void, { backgroundColor: p.well, borderColor: p.void }]} accessible accessibilityLabel={`${what} void on ${voided.on}. ${voided.reason}`}>
      <Text style={[styles.name, { color: p.void }]}>{`${what} void · ${voided.on}`}</Text>
      <Text style={[styles.note, { color: p.ink }]}>{voided.reason}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, gap: space.xs },
  void: { marginTop: space.l },
  name: { fontSize: 17, fontWeight: '600' },
  meta: { fontSize: 14 },
  note: { fontSize: 15, lineHeight: 21, marginTop: space.xs },
  disclaimer: { fontSize: 13, lineHeight: 18, marginTop: space.s },
});
