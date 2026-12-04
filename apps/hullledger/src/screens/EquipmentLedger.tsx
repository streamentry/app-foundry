import { router } from 'expo-router';
import { describeExpiry, equipmentName, EQUIPMENT_LABELS, type VesselSummary } from '../domain';
import { LedgerRow } from '../ui/chart';
import { Body, Button } from '../ui/components';
import { EXPIRY_TONE, EXPIRY_WORD } from '../ui/theme';

export function EquipmentLedger({ v }: { v: VesselSummary }) {
  return (
    <>
      <Body muted>
        Dates exactly as printed on the item or document. HullLedger only counts down to the date you enter — it
        cannot tell whether equipment works or meets any rule.
      </Body>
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
            a11yLabel={`${name}. ${EXPIRY_WORD[e.status].toLowerCase()}. Your date ${e.item.expires}. ${detail}.`}
            hint="Edit this date"
            onPress={() => router.push({ pathname: '/equipment-form', params: { vesselId: v.vessel.id, id: e.item.id } })}
          />
        );
      })}
      <Button kind="quiet" label="Add an equipment date" onPress={() => router.push({ pathname: '/equipment-form', params: { vesselId: v.vessel.id } })} />
    </>
  );
}
