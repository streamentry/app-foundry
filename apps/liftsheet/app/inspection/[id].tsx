import { router, Stack, useLocalSearchParams } from 'expo-router';
import { setItemGrade } from '../../src/data/repository';
import { formatNumber, vehicleLabel, type Item } from '../../src/domain/index.ts';
import { callCustomer, textCustomer } from '../../src/services/contact';
import { shareReportPdf } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, EmptyState, IconButton, PageHeader, Screen, SectionLabel } from '../../src/ui/components';
import { InspectionActions } from '../../src/ui/InspectionActions';
import { InspectionHeader } from '../../src/ui/InspectionHeader';
import { SystemRow } from '../../src/ui/SystemRow';
import { TotalBar } from '../../src/ui/TotalBar';
import { useRunner } from '../../src/ui/useRunner';

export default function InspectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, items, lines, settings, today, refresh } = useRecords();
  const { message, setMessage, busy, run } = useRunner();
  const summary = summaries.find((s) => s.inspection.id === id);
  if (!summary) {
    return (
      <Screen>
        <EmptyState icon="travel" title="Inspection not found"><Button kind="quiet" icon="chevronLeft" label="Back" onPress={() => router.dismissTo('/')} /></EmptyState>
      </Screen>
    );
  }
  const inspection = summary.inspection;
  const mine = items.filter((i) => i.inspectionId === inspection.id);
  const myLines = lines.filter((l) => l.inspectionId === inspection.id);
  const grade = (item: Item, g: Item['grade']) => void run(async () => { await setItemGrade(item.id, g); await refresh(); return null; });
  const lineParams = (item: Item) => ({ inspectionId: inspection.id, itemId: item.id });

  return (
    <Screen footer={(
      <TotalBar
        totals={summary.totals}
        currency={inspection.currency}
        taxBps={inspection.taxBps}
        action={<Button icon="receipt" label="Estimate" accessibilityLabel="Open the estimate" onPress={() => router.push({ pathname: '/estimate/[id]', params: { id: inspection.id } })} />}
      />
    )}
    >
      <Stack.Screen options={{ title: formatNumber(inspection.number) }} />
      <PageHeader
        eyebrow={formatNumber(inspection.number)}
        title={vehicleLabel(inspection)}
        icon="travel"
        right={<IconButton icon="edit" label="Edit vehicle" onPress={() => router.push({ pathname: '/vehicle-form', params: { id: inspection.id } })} />}
      />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <InspectionHeader
        summary={summary}
        onCall={() => void run(async () => { await callCustomer(inspection.phone); return null; })}
        onText={() => void run(async () => { await textCustomer(inspection, myLines, settings); return null; })}
      />
      <SectionLabel icon="list">Systems</SectionLabel>
      {mine.map((item) => (
        <SystemRow
          key={item.id}
          item={item}
          lines={myLines.filter((l) => l.itemId === item.id)}
          currency={inspection.currency}
          onGrade={(g) => grade(item, g)}
          onEdit={() => router.push({ pathname: '/item-form', params: lineParams(item) })}
          onAddLine={() => router.push({ pathname: '/line-form', params: lineParams(item) })}
          onEditLine={(l) => router.push({ pathname: '/line-form', params: { ...lineParams(item), lineId: l.id } })}
        />
      ))}
      <Button kind="quiet" icon="add" label="Add system" accessibilityLabel="Add a system to inspect" onPress={() => router.push({ pathname: '/item-form', params: { inspectionId: inspection.id } })} />
      {inspection.notes ? <><SectionLabel icon="note">Notes</SectionLabel><Body>{inspection.notes}</Body></> : null}
      <InspectionActions inspection={inspection} today={today} run={run} busy={busy} refresh={refresh} onShareReport={() => shareReportPdf(inspection, mine, settings)} />
    </Screen>
  );
}
