import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatNumber, vehicleTag, vinWarning, type Summary } from '../domain/index.ts';
import { IconButton } from './components';
import { FieldWarning } from './fields';
import { GradeBar, StateTag } from './status';
import { fonts, space, tabular, useLiftTheme } from './theme';

function Fact({ icon, text, label }: { icon: Parameters<typeof Icon>[0]['name']; text: string; label: string }) {
  const { p } = useLiftTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${text}`} style={styles.fact}>
      <Icon name={icon} size={18} color={p.muted} />
      <Text style={[styles.factText, tabular, { color: p.ink }]}>{text}</Text>
    </View>
  );
}

/** Vehicle facts, the customer with call and text keys, and the grade bar for the whole sheet. */
export function InspectionHeader({ summary, onCall, onText }: { summary: Summary; onCall: () => void; onText: () => void }) {
  const { p } = useLiftTheme();
  const i = summary.inspection;
  const warning = vinWarning(i.vin);
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.facts}>
        <Fact icon="number" label="Inspection number" text={formatNumber(i.number)} />
        {vehicleTag(i) ? <Fact icon="tag" label="Plate or VIN" text={vehicleTag(i)} /> : null}
        {i.odometer !== null ? <Fact icon="gauge" label="Odometer" text={`${i.odometer.toLocaleString()} ${i.odometerUnit}`} /> : null}
        <Fact icon="calendar" label="Inspected" text={i.inspectedOn} />
      </View>
      {i.vin ? <Text style={[styles.vin, tabular, { color: p.muted }]} selectable>{`VIN ${i.vin}`}</Text> : null}
      {warning ? <FieldWarning text={warning} /> : null}
      {i.customerName || i.phone ? (
        <View style={styles.customer}>
          <Icon name="person" size={18} color={p.muted} />
          <Text style={[styles.customerText, { color: p.ink }]}>{[i.customerName, i.phone].filter(Boolean).join('  ·  ')}</Text>
          {i.phone ? <IconButton icon="call" label="Call customer" onPress={onCall} /> : null}
          {i.phone ? <IconButton icon="message" label="Text customer" onPress={onText} /> : null}
        </View>
      ) : null}
      <GradeBar counts={summary.counts} />
      {i.status === 'done' ? <View style={styles.done}><StateTag word="DONE" icon="done" color={p.declined} /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: space.l, gap: space.m, marginBottom: space.s },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, rowGap: space.s },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  factText: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700' },
  vin: { fontFamily: fonts.body, fontSize: 14 },
  customer: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  customerText: { flex: 1, minWidth: 120, fontFamily: fonts.body, fontSize: 16 },
  done: { flexDirection: 'row' },
});
