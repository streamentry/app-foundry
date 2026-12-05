import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { describeCounts, sortFindings, sortVisits, summarizeBuilding } from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PanelHeader, Screen, SectionLabel } from '../../src/ui/components';
import { EmptyPanel } from '../../src/ui/controls';
import { FindingRow, VisitRow } from '../../src/ui/Rows';
import { ShaftStack } from '../../src/ui/ShaftStack';
import { space, useHoistTheme } from '../../src/ui/theme';

export default function BuildingScreen() {
  const { p } = useHoistTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { buildings, units, tasks, visits, findings, today } = useRecords();
  const building = buildings.find((b) => b.id === id);

  if (!building) {
    return (
      <Screen>
        <Body>This building is no longer in your records.</Body>
        <Button kind="quiet" label="Back to route" onPress={() => router.dismissAll()} />
      </Screen>
    );
  }

  const own = findings.filter((f) => f.buildingId === building.id);
  const summary = summarizeBuilding(building, units, tasks, own, today);
  const unitName = (unitId: string) => units.find((u) => u.id === unitId)?.designation ?? 'Unit';
  const recent = sortVisits(visits.filter((v) => v.buildingId === building.id)).slice(0, 8);

  return (
    <Screen
      footer={
        <>
          {summary.units.length > 0 ? (
            <Button label="Log visit" onPress={() => router.push({ pathname: '/visit-form', params: { buildingId: building.id } })} />
          ) : null}
          <Button kind={summary.units.length > 0 ? 'quiet' : 'primary'} label="Add a unit"
            onPress={() => router.push({ pathname: '/unit-form', params: { buildingId: building.id } })} />
        </>
      }
    >
      <Stack.Screen options={{
        title: '',
        headerRight: () => <HeaderLink label="Edit" accessibilityLabel={`Edit ${building.name}`} onPress={() => router.push({ pathname: '/building-form', params: { id: building.id } })} />,
      }} />
      <PanelHeader reference={describeCounts(summary.counts, summary.units.length).toUpperCase()} title={building.name} note={building.address || undefined} />
      {building.accessNotes ? <Banner text={`Access: ${building.accessNotes}`} /> : null}

      <SectionLabel>Units</SectionLabel>
      {summary.units.length === 0 ? (
        <EmptyPanel title="Add the first unit.">
          <Body muted>Add each elevator or escalator in this building, then give it tasks from your templates.</Body>
        </EmptyPanel>
      ) : (
        <ShaftStack units={summary.units} today={today}
          onOpenUnit={(unitId) => router.push({ pathname: '/unit/[id]', params: { id: unitId } })} />
      )}

      <SectionLabel>Findings</SectionLabel>
      {own.length === 0 ? <Body muted>No findings recorded for this building.</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {sortFindings(own).map((f) => <FindingRow key={f.id} finding={f} unitName={unitName(f.unitId)} />)}
        </View>
      )}

      <SectionLabel>Recent visits</SectionLabel>
      {recent.length === 0 ? <Body muted>No visits logged yet.</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {recent.map((v) => <VisitRow key={v.id} visit={v} unitName={unitName(v.unitId)} />)}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: 4, overflow: 'hidden', marginBottom: space.l },
});
