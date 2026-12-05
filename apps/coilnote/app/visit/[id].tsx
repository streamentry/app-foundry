import { Alert, Share, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteVisit } from '../../src/data/repository';
import { computeResults, resultFor } from '../../src/domain/calc';
import { KIND_LABELS, type ReadingKey, type Visit } from '../../src/domain/model';
import { visitShareText } from '../../src/domain/share';
import { displayTenths, toDisplayTemp, UNIT_LABEL, type TempUnit } from '../../src/domain/units';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, PanelHeader, Screen, SectionLabel, SidePanel } from '../../src/ui/components';
import { ResultReadout } from '../../src/ui/ResultReadout';
import { fonts, space, tabular, useCoilTheme } from '../../src/ui/theme';

function ReadingLine({ label, reading, field, unit }: { label: string; reading: Visit['reading']; field: ReadingKey; unit: TempUnit }) {
  const { p } = useCoilTheme();
  const value = reading[field];
  const text = value === null ? 'not entered' : `${displayTenths(toDisplayTemp(value, unit))} ${UNIT_LABEL[unit]}`;
  return (
    <Text accessibilityLabel={`${label}: ${text}`} style={[styles.line, tabular, { color: p.ink }]}>{`${label}: ${text}`}</Text>
  );
}

export default function VisitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits, equipment, unit, refresh } = useRecords();
  const visit = visits.find((v) => v.id === id);
  const unitRecord = visit ? equipment.find((e) => e.id === visit.equipmentId) : undefined;

  if (!visit || !unitRecord) return <Screen><Banner tone="error" text="This visit no longer exists." /></Screen>;
  const results = computeResults(visit.reading, visit.targets, unit);
  const r = visit.reading;

  const remove = () => {
    Alert.alert('Delete this visit?', `The ${visit.visitedOn} readings for ${unitRecord.name} will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteVisit(visit.id);
          await refresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button label="Share as text" onPress={() => void Share.share({ message: visitShareText(unitRecord, visit, unit) })} />}>
      <PanelHeader reference={`${unitRecord.site || 'No site'} · ${visit.visitedOn}`} title={unitRecord.name} note={KIND_LABELS[unitRecord.kind]} />
      <SidePanel side="low" title="Low side">
        <ReadingLine label="Suction saturation" reading={r} field="suctionSat" unit={unit} />
        <ReadingLine label="Suction line" reading={r} field="suctionLine" unit={unit} />
        <ResultReadout result={resultFor(results, 'superheat')} unit={unit} />
      </SidePanel>
      <SidePanel side="high" title="High side">
        <ReadingLine label="Liquid saturation" reading={r} field="liquidSat" unit={unit} />
        <ReadingLine label="Liquid line" reading={r} field="liquidLine" unit={unit} />
        <ResultReadout result={resultFor(results, 'subcooling')} unit={unit} />
      </SidePanel>
      <SidePanel side="air" title="Air side">
        <ReadingLine label="Return air" reading={r} field="returnAir" unit={unit} />
        <ReadingLine label="Supply air" reading={r} field="supplyAir" unit={unit} />
        <ResultReadout result={resultFor(results, 'split')} unit={unit} />
      </SidePanel>
      <SectionLabel>Also recorded</SectionLabel>
      <ReadingLine label="Outdoor ambient" reading={r} field="ambient" unit={unit} />
      <Body>{visit.addedTenths === null ? 'Refrigerant added: none recorded' : `Refrigerant added: ${displayTenths(visit.addedTenths)} ${visit.addedUnit}`}</Body>
      {visit.notes ? <Body>{`Notes: ${visit.notes}`}</Body> : null}
      <Body muted>Judged against the targets saved with this visit. Changing the unit's targets later does not change it.</Body>
      <Button kind="danger" label="Delete visit" onPress={remove} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { fontFamily: fonts.figure, fontSize: 16, lineHeight: 26, marginBottom: space.xs },
});
