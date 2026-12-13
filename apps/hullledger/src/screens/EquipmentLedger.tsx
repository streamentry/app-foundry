import { router } from 'expo-router';
import { describeExpiry, equipmentName, EQUIPMENT_LABELS, spokenText, type VesselSummary } from '../domain';
import { LedgerRow } from '../ui/chart';
import { Body, Button, EmptyState } from '../ui/components';
import { EXPIRY_TONE, EXPIRY_WORD } from '../ui/theme';

export function EquipmentLedger({ v }: { v: VesselSummary }) {
  const add = () => router.push({ pathname: '/equipment-form', params: { vesselId: v.vessel.id } });
  return (
    <>
      {v.equipment.length === 0 ? (
        <EmptyState icon="shield" title="No expiry dates yet.">
          <Button icon="add" label="Add date" accessibilityLabel="Add an equipment date" onPress={add} />
        </EmptyState>
      ) : null}
      {v.equipment.map((e) => {
        const name = equipmentName(e.item);
        const kind = e.item.label ? EQUIPMENT_LABELS[e.item.kind] : null;
        const detail = [describeExpiry(e), kind].filter(Boolean).join(' · ');
        return (
          <LedgerRow
            key={e.item.id}
            title={name}
            value={e.item.expires}
            tag={{ word: EXPIRY_WORD[e.status], tone: EXPIRY_TONE[e.status] }}
            detail={detail}
            a11yLabel={spokenText(`${name}. ${EXPIRY_WORD[e.status].toLowerCase()}. Your date ${e.item.expires}. ${detail}.`)}
            hint="Edit this date"
            onPress={() => router.push({ pathname: '/equipment-form', params: { vesselId: v.vessel.id, id: e.item.id } })}
          />
        );
      })}
      {v.equipment.length > 0 ? (
        <>
          <Button kind="quiet" icon="add" label="Add date" accessibilityLabel="Add an equipment date" onPress={add} />
          <Body muted>Dates as printed on the item. HullLedger only counts down; it can't tell if equipment works.</Body>
        </>
      ) : null}
    </>
  );
}
