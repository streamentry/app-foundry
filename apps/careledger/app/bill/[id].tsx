import { router, Stack, useLocalSearchParams } from 'expo-router';
import { shareBillPdf } from '../../src/services/report';
import { stationOf, canTransition } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { AppealSection } from '../../src/ui/bill/AppealSection';
import { BillPanel } from '../../src/ui/bill/BillPanel';
import { HistorySection } from '../../src/ui/bill/HistorySection';
import { PrimaryAction } from '../../src/ui/bill/PrimaryAction';
import { RecordPanels } from '../../src/ui/bill/RecordPanels';
import { StatementPanel } from '../../src/ui/bill/StatementPanel';
import { useBillActions } from '../../src/ui/bill/useBillActions';
import { Banner, Body, Button, IconButton, Screen } from '../../src/ui/components';
import { StageTrack } from '../../src/ui/StageTrack';
import { useRunner } from '../../src/ui/useRunner';

export default function BillScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, today } = useApp();
  const bill = records.bills.find((b) => b.id === id);
  const actions = useBillActions(bill);
  const sharer = useRunner();

  if (!bill) {
    return (
      <Screen>
        <Body>This bill is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }
  const currency = records.settings.currency;
  const person = records.recipients.find((r) => r.id === bill.recipientId)?.name ?? '';
  const message = actions.message ?? sharer.message;
  const showAppeal = bill.steps.length > 0 || bill.state === 'question';

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: bill.provider,
          headerRight: () => (
            <IconButton
              icon="share"
              well={false}
              label="Share bill summary as PDF"
              hint="Opens the share sheet"
              disabled={sharer.busy}
              onPress={() => void sharer.run(async () => { await shareBillPdf(bill, person, currency); return null; })}
            />
          ),
        }}
      />
      <StageTrack station={stationOf(bill.state)} voided={bill.state === 'void'} />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => { actions.setMessage(null); sharer.setMessage(null); }} /> : null}
      <BillPanel bill={bill} person={person} currency={currency} />
      <StatementPanel bill={bill} currency={currency} />
      <PrimaryAction bill={bill} actions={actions} />
      {showAppeal ? <AppealSection bill={bill} today={today} busy={actions.busy} onToggle={actions.toggleStep} onRemove={actions.removeStep} /> : null}
      <RecordPanels bill={bill} currency={currency} />
      <HistorySection bill={bill} />
      {canTransition(bill.state, 'void') ? <Button kind="danger" icon="void" label="Void bill" accessibilityLabel="Void this bill" onPress={() => actions.open('/void-form')} disabled={actions.busy} /> : null}
      <Body muted>Your records only. Not medical, billing or legal advice.</Body>
    </Screen>
  );
}
