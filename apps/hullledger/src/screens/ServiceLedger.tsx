import { router } from 'expo-router';
import { formatHours, headline, describeDate, describeHours, serviceName, type ServiceSummary, type VesselSummary } from '../domain';
import { LedgerRow } from '../ui/chart';
import { Body, Button } from '../ui/components';
import { SERVICE_WORD } from '../ui/theme';

/** The limit not shown in the headline, so both "whichever first" limits are always visible. */
function otherLimit(s: ServiceSummary): string | null {
  return s.driver === 'hours' ? describeDate(s) : describeHours(s);
}

function figure(s: ServiceSummary): string {
  if (s.driver === 'hours' && s.dueAtMeter !== null) return `${formatHours(s.dueAtMeter)} h`;
  if (s.dueDate) return s.dueDate;
  if (s.dueAtMeter !== null) return `${formatHours(s.dueAtMeter)} h`;
  return '—';
}

export function ServiceLedger({ v }: { v: VesselSummary }) {
  return (
    <>
      {v.services.length === 0 ? (
        <Body muted>
          Add the things you service on this boat — engine oil, impeller, anodes — with your own interval in months,
          engine hours, or both. HullLedger flags whichever limit comes first.
        </Body>
      ) : null}
      {v.services.map((s) => {
        const name = serviceName(s.item);
        const head = headline(s);
        const other = otherLimit(s);
        const detail = [head, other].filter(Boolean).join(' · ');
        return (
          <LedgerRow
            key={s.item.id}
            title={name}
            value={figure(s)}
            tag={{ word: SERVICE_WORD[s.status], tone: s.status }}
            detail={detail}
            a11yLabel={`${name}. ${SERVICE_WORD[s.status].toLowerCase()}. ${detail}.`}
            hint="Opens the service log for this item"
            onPress={() => router.push({ pathname: '/item/[id]', params: { id: s.item.id } })}
          />
        );
      })}
      <Button kind="quiet" label="Add a service item" onPress={() => router.push({ pathname: '/item-form', params: { vesselId: v.vessel.id } })} />
    </>
  );
}
