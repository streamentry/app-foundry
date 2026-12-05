import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { reopenLineRecord } from '../../src/data/repository';
import { estimateTotals, formatNumber, vehicleLabel } from '../../src/domain/index.ts';
import { textCustomer } from '../../src/services/contact';
import { shareEstimatePdf } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Banner, Button, EmptyState, IconButton, PageHeader, Screen } from '../../src/ui/components';
import { LineBlock } from '../../src/ui/EstimateLines';
import { TotalBar } from '../../src/ui/TotalBar';
import { useRunner } from '../../src/ui/useRunner';

export default function EstimateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { inspections, items, lines, settings, refresh } = useRecords();
  const { message, setMessage, busy, run } = useRunner();
  const inspection = inspections.find((i) => i.id === id);
  if (!inspection) {
    return <Screen><EmptyState icon="receipt" title="Estimate not found"><Button kind="quiet" icon="chevronLeft" label="Back" onPress={() => router.dismissTo('/')} /></EmptyState></Screen>;
  }
  const mine = lines.filter((l) => l.inspectionId === inspection.id).sort((a, b) => a.position - b.position);
  const myItems = items.filter((i) => i.inspectionId === inspection.id);
  const totals = estimateTotals(mine, inspection.taxBps);
  const by = (d: 'pending' | 'approved' | 'declined') => mine.filter((l) => l.decision === d);
  const reopen = (lineId: string) => void run(async () => { await reopenLineRecord(lineId); await refresh(); return null; });
  const addLine = () => router.push({ pathname: '/line-form', params: { inspectionId: inspection.id } });

  return (
    <Screen footer={(
      <TotalBar
        totals={totals}
        currency={inspection.currency}
        taxBps={inspection.taxBps}
        action={(
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button icon="share" label="Share PDF" accessibilityLabel="Share the estimate as a PDF" disabled={busy || mine.length === 0} onPress={() => void run(async () => { await shareEstimatePdf(inspection, myItems, mine, settings); return null; })} />
            </View>
            {inspection.phone ? <IconButton icon="message" label="Text customer" disabled={busy || mine.length === 0} onPress={() => void run(async () => { await textCustomer(inspection, mine, settings); return null; })} /> : null}
          </View>
        )}
      />
    )}
    >
      <Stack.Screen options={{ title: formatNumber(inspection.number) }} />
      <PageHeader eyebrow={`${formatNumber(inspection.number)}  ·  ESTIMATE`} title={vehicleLabel(inspection)} icon="receipt" right={<IconButton icon="add" label="Add line" onPress={addLine} />} />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      {mine.length === 0 ? <EmptyState icon="receipt" title="No lines yet"><Button kind="quiet" icon="add" label="Add line" onPress={addLine} /></EmptyState> : null}
      <LineBlock decision="pending" lines={by('pending')} totals={totals.pending} inspection={inspection} onReopen={reopen} />
      <LineBlock decision="approved" lines={by('approved')} totals={totals.approved} inspection={inspection} onReopen={reopen} />
      <LineBlock decision="declined" lines={by('declined')} totals={totals.declined} inspection={inspection} onReopen={reopen} />
    </Screen>
  );
}
