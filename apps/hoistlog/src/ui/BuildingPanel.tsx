import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { taskState, type BuildingSummary } from '../domain';
import { t } from '../i18n';
import { fonts, MIN_TARGET, space, statusColor, useHoistTheme } from './theme';

/** Tiny decorative shaft glyph per unit; the counts line next to it carries the real information in words. */
function MiniStack({ summary, today }: { summary: BuildingSummary; today: string }) {
  const { p } = useHoistTheme();
  return (
    <View style={styles.mini} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {summary.units.slice(0, 8).map((u) => (
        <View key={u.unit.id} style={[styles.miniShaft, { borderColor: p.ink }]}>
          {u.tasks.slice(0, 5).map((t) => (
            <View key={t.id} style={[styles.miniCell, { backgroundColor: statusColor(p, taskState(t, today).status) }]} />
          ))}
        </View>
      ))}
    </View>
  );
}

/** Route row: one accessible button with the building, its counts in words and the hoistway glyph. */
export function BuildingPanel({ summary, today, onPress }: { summary: BuildingSummary; today: string; onPress: () => void }) {
  const { p } = useHoistTheme();
  const { building, units, counts } = summary;
  const line = t.describeCounts(counts, units.length);
  const unitWord = t.unitCount(units.length);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.panels.buildingSpoken(building.name, unitWord, line)}
      accessibilityHint={t.route.opensBuilding}
      onPress={onPress}
      style={({ pressed }) => [styles.panel, { backgroundColor: p.panel, borderColor: pressed ? p.accent : p.rule }]}
    >
      <Icon name="business" size={22} color={p.accent} />
      <View style={styles.text} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.name, { color: p.ink }]}>{building.name}</Text>
        {building.address ? <Text style={[styles.address, { color: p.muted }]} numberOfLines={1}>{building.address}</Text> : null}
        <Text style={[styles.counts, { color: counts.overdue > 0 ? p.overdue : counts.dueMonth > 0 ? p.due : p.muted }]}>{line}</Text>
        <Text style={[styles.units, { color: p.muted }]}>{unitWord.toUpperCase()}</Text>
      </View>
      <MiniStack summary={summary} today={today} />
      <Icon name="chevronRight" size={18} color={p.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { minHeight: MIN_TARGET + 40, flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderStartWidth: 5, borderRadius: 4, padding: space.m, marginBottom: space.s },
  text: { flex: 1 },
  name: { fontFamily: fonts.body, fontSize: 20, lineHeight: 25, fontWeight: '800' },
  address: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  counts: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, fontWeight: '700', marginTop: space.xs },
  units: { fontFamily: fonts.display, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginTop: 2 },
  mini: { flexDirection: 'row', gap: 3, maxWidth: 120, flexWrap: 'wrap', justifyContent: 'flex-end' },
  miniShaft: { width: 12, borderStartWidth: 1.5, borderEndWidth: 1.5, gap: 1.5, paddingVertical: 1.5, minHeight: 14 },
  miniCell: { height: 5 },
});
