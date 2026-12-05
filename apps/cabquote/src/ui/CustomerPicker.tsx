import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { IconButton, Row } from './components';
import { Field } from './fields';
import { RADIUS, space, useCabTheme } from './theme';
import type { CustomerPick } from './useCustomerPick';

/** Type a name to find a customer or add a new one on the spot. No separate customer screen to visit first. */
export function CustomerPicker({ pick }: { pick: CustomerPick }) {
  const { p } = useCabTheme();
  return (
    <View>
      <Field
        label="Customer"
        icon="person"
        value={pick.query}
        onChangeText={pick.setQuery}
        placeholder="Name or phone"
        maxLength={80}
        autoCapitalize="words"
        autoCorrect={false}
      />
      {pick.selected ? (
        <View style={[styles.chosen, { backgroundColor: p.well }]}>
          <Icon name="done" size={20} color={p.paid} />
          <Text style={[styles.chosenText, { color: p.ink }]}>{pick.selected.phone ? `${pick.selected.name} · ${pick.selected.phone}` : pick.selected.name}</Text>
          <IconButton icon="close" well={false} label="Choose a different customer" onPress={pick.clear} />
        </View>
      ) : null}
      {pick.matches.map((c) => (
        <Row key={c.id} icon="person" title={c.name} subtitle={c.phone || c.address || undefined} onPress={() => pick.select(c)}
          accessibilityLabel={`Use customer ${c.name}`} />
      ))}
      {pick.isNew ? (
        <View style={styles.newBlock}>
          <View style={styles.newRow}>
            <Icon name="add" size={18} color={p.accent} weight="semibold" />
            <Text style={[styles.newText, { color: p.ink }]}>{`New customer: ${pick.query.trim()}`}</Text>
          </View>
          <Field label="Phone (optional)" icon="call" value={pick.phone} onChangeText={pick.setPhone} keyboardType="phone-pad" maxLength={40} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chosen: { flexDirection: 'row', alignItems: 'center', gap: space.s, borderRadius: RADIUS.chip, paddingStart: space.m, marginBottom: space.l },
  chosenText: { flex: 1, fontSize: 16, fontWeight: '600' },
  newBlock: { marginTop: space.s },
  newRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.s },
  newText: { flex: 1, fontSize: 15, fontWeight: '600' },
});
