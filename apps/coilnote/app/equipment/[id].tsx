import { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { visitsFor } from '../../src/domain/calc';
import { KIND_LABELS, METERING_LABELS, type Equipment } from '../../src/domain/model';
import { displayTenths, toDisplayDelta, UNIT_LABEL, type TempUnit } from '../../src/domain/units';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PanelHeader, SectionLabel } from '../../src/ui/components';
import { VisitRow } from '../../src/ui/VisitRow';
import { fonts, space, tabular, useCoilTheme } from '../../src/ui/theme';

function targetLines(e: Equipment, unit: TempUnit): string[] {
  const u = UNIT_LABEL[unit];
  const d = (v: number) => displayTenths(toDisplayDelta(v, unit));
  const { superheat, subcooling, split } = e.targets;
  return [
    superheat ? `Superheat ${d(superheat.target)} ± ${d(superheat.tolerance)} ${u}` : 'Superheat: no target set',
    subcooling ? `Subcooling ${d(subcooling.target)} ± ${d(subcooling.tolerance)} ${u}` : 'Subcooling: no target set',
    split ? `Split ${d(split.min)} to ${d(split.max)} ${u}` : 'Split: no target set',
  ];
}

function detailLines(e: Equipment): string[] {
  return [
    [KIND_LABELS[e.kind], METERING_LABELS[e.metering]].join(' · '),
    [e.make, e.model].filter(Boolean).join(' '),
    e.serial ? `Serial ${e.serial}` : '',
    e.refrigerant ? `Refrigerant label: ${e.refrigerant}` : '',
    e.filterSize ? `Filter: ${e.filterSize}` : '',
    e.locationNote,
  ].filter(Boolean);
}

export default function EquipmentDetail() {
  const { p } = useCoilTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { equipment, visits, unit } = useRecords();
  const unitRecord = equipment.find((e) => e.id === id);
  const history = useMemo(() => (unitRecord ? visitsFor(unitRecord.id, visits) : []), [unitRecord, visits]);

  if (!unitRecord) {
    return <View style={styles.missing}><Banner tone="error" text="This unit no longer exists." /></View>;
  }

  const header = (
    <View>
      <PanelHeader
        reference={unitRecord.site || 'No site'}
        title={unitRecord.name}
        right={<HeaderLink label="Edit" accessibilityLabel={`Edit ${unitRecord.name}`} onPress={() => router.push({ pathname: '/equipment-form', params: { id: unitRecord.id } })} />}
      />
      {detailLines(unitRecord).map((line) => <Body key={line} muted>{line}</Body>)}
      <SectionLabel>Your targets</SectionLabel>
      {targetLines(unitRecord, unit).map((line) => (
        <Text key={line} style={[styles.target, tabular, { color: p.ink }]}>{line}</Text>
      ))}
      <SectionLabel>{`Visits (${history.length})`}</SectionLabel>
      {history.length === 0 ? <Body muted>No visits yet. Record the first check to start this unit's baseline.</Body> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList
        data={history}
        keyExtractor={(v) => v.id}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: 130 + insets.bottom }}
        renderItem={({ item }) => (
          <VisitRow visit={item} unit={unit} onPress={() => router.push({ pathname: '/visit/[id]', params: { id: item.id } })} />
        )}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
        <Button label="New check" onPress={() => router.push({ pathname: '/check', params: { equipmentId: unitRecord.id } })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { padding: 20 },
  target: { fontFamily: fonts.figure, fontSize: 15, lineHeight: 24 },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
