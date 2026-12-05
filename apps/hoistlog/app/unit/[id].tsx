import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  describeDue, intervalText, sortFindings, sortVisits, summarizeUnit, taskState, UNIT_TYPE_LABELS, type Task,
} from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, HeaderLink, PanelHeader, Screen, SectionLabel } from '../../src/ui/components';
import { EmptyPanel, StatusTag } from '../../src/ui/controls';
import { FindingRow, VisitRow } from '../../src/ui/Rows';
import { fonts, MIN_TARGET, space, tabular, useHoistTheme } from '../../src/ui/theme';

function TaskRow({ task, today }: { task: Task; today: string }) {
  const { p } = useHoistTheme();
  const state = taskState(task, today);
  const due = describeDue(state);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${task.name}. ${intervalText(task.intervalMonths)}. ${task.lastDone ? `Last done ${task.lastDone}. ` : ''}${due}. ${state.status === 'overdue' ? 'Overdue' : state.status === 'dueMonth' ? 'Due this month' : state.status === 'ok' ? 'Okay' : 'No date'}.`}
      accessibilityHint="Edit this task"
      onPress={() => router.push({ pathname: '/task-form', params: { id: task.id } })}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.taskName, { color: p.ink }]}>{task.name}</Text>
        <Text style={[styles.taskMeta, tabular, { color: p.muted }]}>{task.lastDone ? `${intervalText(task.intervalMonths)} · last done ${task.lastDone}` : intervalText(task.intervalMonths)}</Text>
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
        <Body>This unit is no longer in your records.</Body>
        <Button kind="quiet" label="Back to route" onPress={() => router.dismissAll()} />
      </Screen>
    );
  }

  const summary = summarizeUnit(unit, tasks, findings, today);
  const own = findings.filter((f) => f.unitId === unit.id);
  const history = sortVisits(visits.filter((v) => v.unitId === unit.id)).slice(0, 12);
  const identity = [unit.registry && `Registry ${unit.registry}`, unit.capacity && `Capacity ${unit.capacity}`, unit.floors && `Floors ${unit.floors}`].filter(Boolean).join(' · ');

  return (
    <Screen footer={<Button label="Log visit" onPress={() => router.push({ pathname: '/visit-form', params: { buildingId: building.id, unitId: unit.id } })} />}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => <HeaderLink label="Edit" accessibilityLabel={`Edit ${unit.designation}`} onPress={() => router.push({ pathname: '/unit-form', params: { id: unit.id } })} />,
      }} />
      <PanelHeader reference={`${building.name.toUpperCase()} · ${UNIT_TYPE_LABELS[unit.type].toUpperCase()}`} title={unit.designation} note={identity || undefined} />

      <SectionLabel>Tasks</SectionLabel>
      {summary.tasks.length === 0 ? (
        <EmptyPanel title="Add tasks from templates.">
          <Body muted>Pick the recurring tasks this unit needs from your template list. You set the intervals.</Body>
        </EmptyPanel>
      ) : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {summary.tasks.map((t) => <TaskRow key={t.id} task={t} today={today} />)}
        </View>
      )}
      <Button kind="quiet" label="Add tasks from templates" onPress={() => router.push({ pathname: '/task-picker', params: { unitId: unit.id } })} />
      <Button kind="quiet" label="Add a custom task" onPress={() => router.push({ pathname: '/task-form', params: { unitId: unit.id } })} />

      <SectionLabel>Findings</SectionLabel>
      {own.length === 0 ? <Body muted>No findings recorded for this unit.</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {sortFindings(own).map((f) => <FindingRow key={f.id} finding={f} unitName={unit.designation} />)}
        </View>
      )}

      <SectionLabel>Visit history</SectionLabel>
      {history.length === 0 ? <Body muted>No visits logged for this unit yet.</Body> : (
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
