import { StyleSheet, Text, View } from 'react-native';
import { Button, Field } from './components';
import { fonts, space, useSlipTheme } from './theme';
import { deviceDecimalSeparator, localizeNumberText } from '../domain/index.ts';

const SEP = deviceDecimalSeparator();

export interface LineDraft {
  readonly key: string;
  readonly description: string;
  readonly qty: string;
  readonly unit: string;
  readonly price: string;
}

/** One editable line item: description, quantity (hundredths), unit and unit price. */
export function LineEditor({ index, line, onChange, onRemove, total }: {
  index: number; line: LineDraft; onChange: (next: LineDraft) => void; onRemove: () => void; total: string | null;
}) {
  const { p } = useSlipTheme();
  const n = index + 1;
  return (
    <View style={[styles.box, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.heading, { color: p.muted }]}>{`LINE ${n}`}</Text>
      <Field label={`Line ${n} description`} value={line.description} maxLength={100} placeholder="What is being added or removed"
        onChangeText={(description) => onChange({ ...line, description })} />
      <View style={styles.pair}>
        <View style={styles.half}>
          <Field label={`Line ${n} quantity`} value={line.qty} keyboardType="decimal-pad" maxLength={9} placeholder="1"
            onChangeText={(qty) => onChange({ ...line, qty })} />
        </View>
        <View style={styles.half}>
          <Field label={`Line ${n} unit`} value={line.unit} maxLength={20} placeholder="ea, hr, m"
            onChangeText={(unit) => onChange({ ...line, unit })} />
        </View>
      </View>
      <Field label={`Line ${n} unit price`} value={line.price} keyboardType="decimal-pad" maxLength={14} placeholder={localizeNumberText('0.00', SEP)}
        help={total ? `Line total ${total}` : 'Quantity in hundredths, price in cents, rounded half up.'}
        onChangeText={(price) => onChange({ ...line, price })} />
      <Button kind="quiet" label={`Remove line ${n}`} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 2, padding: space.m, marginBottom: space.l },
  heading: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', letterSpacing: 1.4, marginBottom: space.s },
  pair: { flexDirection: 'row', gap: space.m },
  half: { flex: 1 },
});
