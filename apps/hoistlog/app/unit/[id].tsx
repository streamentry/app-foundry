import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  sortFindings, sortVisits, summarizeUnit, taskState, type Task,
} from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { t } from '../../src/i18n';
import { Body, Button, EmptyState, IconButton, PanelHeader, Screen, SectionLabel } from '../../src/ui/components';
import { StatusTag } from '../../src/ui/controls';
import { FindingRow, VisitRow } from '../../src/ui/Rows';
import { fonts, MIN_TARGET, space, tabular, useHoistTheme } from '../../src/ui/theme';

function TaskRow({ task, today }: { task: Task; today: string }) {
  const { p } = useHoistTheme();
  const state = taskState(task, today);
  const due = t.describeDue(state);
  const interval = t.intervalText(task.intervalMonths);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.unit.taskRow(task.name, interval, task.lastDone, due, t.statusSpoken[state.status])}
      accessibilityHint={t.unit.editTaskHint}
      onPress={() => router.push({ pathname: '/task-form', params: { id: task.id } })}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.taskName, { color: p.ink }]}>{task.name}</Text>
        <Text style={[styles.taskMeta, tabular, { color: p.muted }]}>{task.lastDone ? t.unit.intervalLastDone(interval, task.lastDone) : interval}</Text>
        <Text style={[styles.taskMeta, tabular, { color: p.muted }]}>{due}</Text>
        <View style={{ marginTop: space.xs }}><StatusTag status={state.status} /></View>
      </View>
    </Pressable>
  );
}

export default function UnitScreen() {
  const { p } = useHoistTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { buildings, units, tasks, visits, findings, today } = useRecords();
  const unit = units.find((u) => u.id === id);
  const building = unit ? buildings.find((b) => b.id === unit.buildingId) : undefined;

  if (!unit || !building) {
    return (
      <Screen>
        <Body>{t.common.unitGone}</Body>
        <Button kind="quiet" label={t.common.backToRoute} icon="chevronLeft" onPress={() => router.dismissAll()} />
      </Screen>
    );
  }

  const summary = summarizeUnit(unit, tasks, findings, today);
  const own = findings.filter((f) => f.unitId === unit.id);
  const history = sortVisits(visits.filter((v) => v.unitId === unit.id)).slice(0, 12);
  const identity = [
    unit.registry && t.unit.registry(unit.registry),
    unit.capacity && t.unit.capacity(unit.capacity),
    unit.floors && t.unit.floors(unit.floors),
  ].filter(Boolean).join(' · ');

  return (
    <Screen footer={<Button label={t.common.logVisit} icon="wrench" onPress={() => router.push({ pathname: '/visit-form', params: { buildingId: building.id, unitId: unit.id } })} />}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => <IconButton icon="edit" label={t.common.editNamed(unit.designation)} onPress={() => router.push({ pathname: '/unit-form', params: { id: unit.id } })} />,
      }} />
      <PanelHeader reference={`${building.name.toUpperCase()} · ${t.unitTypes[unit.type].toUpperCase()}`} title={unit.designation} note={identity || undefined} />

      <SectionLabel>{t.unit.sectionTasks}</SectionLabel>
      {summary.tasks.length === 0 ? (
        <EmptyState icon="checklist" title={t.unit.emptyTasksTitle} hint={t.unit.emptyTasksHint} />
      ) : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {summary.tasks.map((task) => <TaskRow key={task.id} task={task} today={today} />)}
        </View>
      )}
      <Button kind="quiet" label={t.unit.addFromTemplates} icon="list" onPress={() => router.push({ pathname: '/task-picker', params: { unitId: unit.id } })} />
      <Button kind="quiet" label={t.unit.addCustomTask} icon="add" onPress={() => router.push({ pathname: '/task-form', params: { unitId: unit.id } })} />

      <SectionLabel>{t.unit.sectionFindings}</SectionLabel>
      {own.length === 0 ? <Body muted>{t.unit.noFindings}</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {sortFindings(own).map((f) => <FindingRow key={f.id} finding={f} unitName={unit.designation} />)}
        </View>
      )}

      <SectionLabel>{t.unit.sectionVisitHistory}</SectionLabel>
      {history.length === 0 ? <Body muted>{t.unit.noVisits}</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {history.map((v) => <VisitRow key={v.id} visit={v} unitName={unit.designation} />)}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: 4, overflow: 'hidden', marginBottom: space.l },
  row: { minHeight: MIN_TARGET + 12, padding: space.m, borderBottomWidth: StyleSheet.hairlineWidth },
  taskName: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  taskMeta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
});
