import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describeEquipment, equipmentDays, equipmentFormula } from '../domain/drying';
import { EQUIPMENT_LABELS, type Equipment } from '../domain/model';
import { CARD_RADIUS, fonts, space, tabular, useDryTheme } from './theme';

/** One placed unit with its inclusive equipment days and the formula behind that number. */
export function EquipmentRow({ item, roomName, today, onPress }: {
  item: Equipment; roomName: string | null; today: string; onPress: () => void;
}) {
  const { p } = useDryTheme();
  const days = equipmentDays(item, today);
  const name = item.label ? `${EQUIPMENT_LABELS[item.kind]} ${item.label}` : EQUIPMENT_LABELS[item.kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describeEquipment(item, today, roomName)}
      accessibilityHint="Opens the equipment record"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: pressed ? p.accent : p.rule }]}
    >
      <View style={styles.text} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.name, { color: p.ink }]}>{roomName ? `${name} · ${roomName}` : name}</Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>
          {item.removedOn ? `Placed ${item.placedOn}, removed ${item.removedOn}` : `Placed ${item.placedOn}, still on site`}
        </Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{equipmentFormula(item, today)}</Text>
      </View>
      <Text style={[styles.days, tabular, { color: p.ink }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {days}
        <Text style={[styles.unit, { color: p.muted }]}>{days === 1 ? ' day' : ' days'}</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, borderRadius: CARD_RADIUS, borderWidth: 1, padding: space.m, marginBottom: space.s, flexDirection: 'row', alignItems: 'center', gap: space.m },
  text: { flex: 1 },
  name: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  days: { fontFamily: fonts.display, fontSize: 24, fontWeight: '700' },
  unit: { fontSize: 14, fontWeight: '500' },
});
