import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { sortFindings, sortVisits, summarizeBuilding } from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { t } from '../../src/i18n';
import { Banner, Body, Button, EmptyState, IconButton, PanelHeader, Screen, SectionLabel } from '../../src/ui/components';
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
        <Body>{t.common.buildingGone}</Body>
        <Button kind="quiet" label={t.common.backToRoute} icon="chevronLeft" onPress={() => router.dismissAll()} />
      </Screen>
    );
  }

  const own = findings.filter((f) => f.buildingId === building.id);
  const summary = summarizeBuilding(building, units, tasks, own, today);
  const unitName = (unitId: string) => units.find((u) => u.id === unitId)?.designation ?? t.common.unitWord;
  const recent = sortVisits(visits.filter((v) => v.buildingId === building.id)).slice(0, 8);

  return (
    <Screen
      footer={
        <>
          {summary.units.length > 0 ? (
            <Button label={t.common.logVisit} icon="wrench" onPress={() => router.push({ pathname: '/visit-form', params: { buildingId: building.id } })} />
          ) : null}
          <Button kind={summary.units.length > 0 ? 'quiet' : 'primary'} label={t.building.addUnit} icon="add"
            onPress={() => router.push({ pathname: '/unit-form', params: { buildingId: building.id } })} />
        </>
      }
    >
      <Stack.Screen options={{
        title: '',
        headerRight: () => <IconButton icon="edit" label={t.common.editNamed(building.name)} onPress={() => router.push({ pathname: '/building-form', params: { id: building.id } })} />,
      }} />
      <PanelHeader reference={t.describeCounts(summary.counts, summary.units.length).toUpperCase()} title={building.name} note={building.address || undefined} />
      {building.accessNotes ? <Banner text={t.building.accessLine(building.accessNotes)} /> : null}

      <SectionLabel>{t.building.sectionUnits}</SectionLabel>
      {summary.units.length === 0 ? (
        <EmptyState icon="stairs" title={t.building.emptyUnitsTitle} hint={t.building.emptyUnitsHint} />
      ) : (
        <ShaftStack units={summary.units} today={today}
          onOpenUnit={(unitId) => router.push({ pathname: '/unit/[id]', params: { id: unitId } })} />
      )}

      <SectionLabel>{t.building.sectionFindings}</SectionLabel>
      {own.length === 0 ? <Body muted>{t.building.noFindings}</Body> : (
        <View style={[styles.table, { borderColor: p.rule }]}>
          {sortFindings(own).map((f) => <FindingRow key={f.id} finding={f} unitName={unitName(f.unitId)} />)}
        </View>
      )}

      <SectionLabel>{t.building.sectionRecentVisits}</SectionLabel>
      {recent.length === 0 ? <Body muted>{t.building.noVisits}</Body> : (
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
