import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteDraftChangeOrder, saveChangeOrder } from '../../src/data/repository';
import { formatCoNumber, sendChangeOrder, type ChangeOrder } from '../../src/domain/index.ts';
import { shareChangeOrderPdf } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, Screen } from '../../src/ui/components';
import { LinesBlock, RecordsBlock, SlipFace, SumBlock } from '../../src/ui/CoDetail';
import { hapticSuccess } from '../../src/ui/haptics';

function Actions({ co, onSend, onDelete, onShare }: { co: ChangeOrder; onSend: () => void; onDelete: () => void; onShare: () => void }) {
  const go = (pathname: '/co-form' | '/co-decision', params: Record<string, string>) => router.push({ pathname, params });
  return (
    <>
      {co.status === 'draft' ? <Button label="Mark as sent" onPress={onSend} hint="Locks the slip so it can no longer be edited" /> : null}
      {co.status === 'draft' ? <Button kind="quiet" label="Edit draft" onPress={() => go('/co-form', { id: co.id })} /> : null}
      {co.status === 'sent' ? <Button label="Record approval" onPress={() => go('/co-decision', { id: co.id, mode: 'approve' })} /> : null}
      {co.status === 'sent' ? <Button kind="quiet" label="Record rejection" onPress={() => go('/co-decision', { id: co.id, mode: 'reject' })} /> : null}
      <Button kind="quiet" label="Share PDF" hint="Shares this slip as a PDF" onPress={onShare} />
      {co.status !== 'void' ? <Button kind="quiet" label="Void change order" onPress={() => go('/co-decision', { id: co.id, mode: 'void' })} /> : null}
      {co.status === 'draft' ? <Button kind="danger" label="Delete draft" onPress={onDelete} /> : null}
    </>
  );
}

export default function ChangeOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { changeOrders, projects, summaries, settings, today, refresh } = useRecords();
  const [message, setMessage] = useState<string | null>(null);
  const co = changeOrders.find((c) => c.id === id);
  const project = projects.find((p) => p.id === co?.projectId);
  const summary = summaries.find((s) => s.project.id === project?.id);
  if (!co || !project || !summary) return <Screen><Body>This change order no longer exists.</Body></Screen>;
  const label = formatCoNumber(co.number);

  const fail = (e: unknown, fallback: string) => setMessage(e instanceof Error ? e.message : fallback);

  const send = () => Alert.alert(
    `Mark ${label} as sent?`,
    'Use this once the client has the slip. A sent slip cannot be edited; corrections are written as a new change order.',
    [{ text: 'Cancel', style: 'cancel' }, {
      text: 'Mark as sent', onPress: async () => {
        try { await saveChangeOrder(sendChangeOrder(co, today)); hapticSuccess(); await refresh(); } catch (e: unknown) { fail(e, 'Could not mark as sent.'); }
      },
    }],
  );

  const remove = () => Alert.alert(
    `Delete draft ${label}?`,
    `The draft is removed. ${label} is never reused: the ledger keeps a line saying "${label} deleted draft". This cannot be undone.`,
    [{ text: 'Cancel', style: 'cancel' }, {
      text: 'Delete draft', style: 'destructive', onPress: async () => {
        try { await deleteDraftChangeOrder(co.id, today); await refresh(); router.back(); } catch (e: unknown) { fail(e, 'Could not delete the draft.'); }
      },
    }],
  );

  const share = () => {
    setMessage(null);
    shareChangeOrderPdf(co, project, changeOrders, settings).catch((e: unknown) => fail(e, 'The PDF could not be made.'));
  };

  return (
    <Screen>
      {message ? <Banner tone="error" text={message} onDismiss={() => setMessage(null)} /> : null}
      <SlipFace co={co} project={project} />
      <LinesBlock co={co} currency={project.currency} />
      <SumBlock co={co} summary={summary} />
      <RecordsBlock co={co} />
      <Actions co={co} onSend={send} onDelete={remove} onShare={share} />
    </Screen>
  );
}
