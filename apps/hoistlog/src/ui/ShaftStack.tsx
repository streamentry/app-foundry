import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { taskCode, taskState, type UnitSummary } from '../domain';
import { t } from '../i18n';
import { fonts, MIN_TARGET, space, statusColor, tabular, useHoistTheme, useLargeText } from './theme';

const SHAFT_WIDTH = 88;
const CELL_HEIGHT = 44;

function unitSpoken(s: UnitSummary, today: string): string {
  const tasks = s.tasks.map((task) => t.taskSpoken(task.name, t.status[taskState(task, today).status].toLowerCase()));
  return t.unitSpoken(s.unit.designation, t.unitTypes[s.unit.type], tasks);
}

function Shaft({ summary, today, onOpen }: { summary: UnitSummary; today: string; onOpen: (unitId: string) => void }) {
  const { p } = useHoistTheme();
  const { unit, tasks } = summary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unitSpoken(summary, today)}
      accessibilityHint={t.unit.opensUnit}
      onPress={() => onOpen(unit.id)}
      style={({ pressed }) => [styles.shaft, { borderColor: p.ink, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[styles.shaftHead, { borderBottomColor: p.rule }]}>
          <Text style={[styles.designation, { color: p.ink }]} numberOfLines={2}>{unit.designation.toUpperCase()}</Text>
          <Text style={[styles.typeCode, { color: p.muted }]}>{t.unitTypeCodes[unit.type]}</Text>
        </View>
        {tasks.length === 0 ? (
          <View style={[styles.cell, { backgroundColor: p.well }]}>
            <Text style={[styles.cellStatus, { color: p.muted }]}>{t.unit.noTasksShort}</Text>
          </View>
        ) : tasks.map((task) => {
          const { status } = taskState(task, today);
          const c = statusColor(p, status);
          return (
            <View key={task.id} style={[styles.cell, { backgroundColor: p.well }]}>
              <View style={[styles.cellBar, { backgroundColor: c }]} />
              <Text style={[styles.cellCode, { color: p.ink }]} numberOfLines={1}>{taskCode(task.name)}</Text>
              <Text style={[styles.cellStatus, { color: c }]} numberOfLines={1}>{t.statusShort[status]}</Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

function ListUnit({ summary, today, onOpen }: { summary: UnitSummary; today: string; onOpen: (unitId: string) => void }) {
  const { p } = useHoistTheme();
  const { unit, tasks } = summary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unitSpoken(summary, today)}
      accessibilityHint={t.unit.opensUnit}
      onPress={() => onOpen(unit.id)}
      style={({ pressed }) => [styles.listUnit, { borderColor: p.ink, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <Text style={[styles.listTitle, { color: p.ink }]}>{unit.designation.toUpperCase()} · {t.unitTypes[unit.type].toUpperCase()}</Text>
      {tasks.length === 0 ? <Text style={[styles.listLine, { color: p.muted }]}>{t.unit.noTasksYet}</Text> : null}
      {tasks.map((task) => {
        const state = taskState(task, today);
        return (
          <View key={task.id} style={styles.listRow}>
            <Text style={[styles.listLine, { color: p.ink }]}>{task.name}</Text>
            <Text style={[styles.listStatus, { color: statusColor(p, state.status) }]}>{t.status[state.status]}</Text>
            <Text style={[styles.listLine, tabular, { color: p.muted }]}>{t.describeDue(state)}</Text>
          </View>
        );
      })}
    </Pressable>
  );
}

/**
 * The hoistway stack: each unit is a vertical shaft of task cells, side by side. Every cell carries a
 * word as well as a colour. With large system text it becomes a plain list. Row direction follows the
 * layout direction, so the shafts run in reverse order in right-to-left languages.
 */
export function ShaftStack({ units, today, onOpenUnit }: { units: readonly UnitSummary[]; today: string; onOpenUnit: (unitId: string) => void }) {
  const large = useLargeText();
  if (large) {
    return <View>{units.map((s) => <ListUnit key={s.unit.id} summary={s} today={today} onOpen={onOpenUnit} />)}</View>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stack} accessibilityLabel={t.unit.unitsInBuilding}>
      {units.map((s) => <Shaft key={s.unit.id} summary={s} today={today} onOpen={onOpenUnit} />)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stack: { flexDirection: 'row', gap: space.s, paddingVertical: space.xs },
  shaft: { width: SHAFT_WIDTH, borderRadius: 4, borderStartWidth: 3, borderEndWidth: 3, borderTopWidth: 1, borderBottomWidth: 1, overflow: 'hidden' },
  shaftHead: { minHeight: MIN_TARGET, paddingHorizontal: space.xs, paddingVertical: space.s, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  designation: { fontFamily: fonts.display, fontSize: 18, fontWeight: '800', letterSpacing: 0.5, textAlign: 'center' },
  typeCode: { fontFamily: fonts.display, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  cell: { minHeight: CELL_HEIGHT, marginTop: 2, paddingTop: 5, paddingHorizontal: space.xs, alignItems: 'center', justifyContent: 'center' },
  cellBar: { position: 'absolute', top: 0, start: 0, end: 0, height: 3 },
  cellCode: { fontFamily: fonts.display, fontSize: 15, fontWeight: '800', letterSpacing: 0.6 },
  cellStatus: { fontFamily: fonts.display, fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  listUnit: { borderWidth: 1, borderStartWidth: 4, borderRadius: 4, padding: space.m, marginBottom: space.s },
  listTitle: { fontFamily: fonts.display, fontSize: 20, fontWeight: '800', letterSpacing: 0.6, marginBottom: space.xs },
  listRow: { marginTop: space.s },
  listLine: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  listStatus: { fontFamily: fonts.display, fontSize: 14, fontWeight: '800', letterSpacing: 1 },
});
