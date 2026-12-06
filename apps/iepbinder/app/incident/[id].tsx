import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { changeIncident, deleteIncident } from '../../src/data/repository';
import { INCIDENT_LABELS, LEARNED_LABELS, ROLE_LABELS, transitionIncident } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, Row, Screen, SectionLabel } from '../../src/ui/components';
import { confirm } from '../../src/ui/confirm';
import { DetailHeader } from '../../src/ui/DetailHeader';
import { showDate, showTime } from '../../src/ui/format';
import { StatusChip } from '../../src/ui/status';
import { incidentTone, useBinderTheme } from '../../src/ui/theme';
import { useRunner } from '../../src/ui/useRunner';

export default function IncidentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { p } = useBinderTheme();
  const { records, today, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const incident = records.incidents.find((i) => i.id === id);
  const child = records.children.find((c) => c.id === incident?.childId);
  if (!incident || !child) return <Screen><Body>This incident is no longer in your binder.</Body></Screen>;

  const move = (to: 'followUp' | 'closed') => void run(async () => {
    if (to === 'closed') {
      const ok = await confirm('Close this incident?', 'It stays in the binder as closed. It cannot be reopened.', 'Close incident');
      if (!ok) return null;
    }
    await changeIncident(incident.id, (stored) => transitionIncident(stored, to, today));
    await refresh();
    return null;
  });

  const remove = () => void run(async () => {
    if (!(await confirm('Delete this incident?', 'It is removed from the binder. This cannot be undone.', 'Delete incident'))) return null;
    await deleteIncident(incident.id);
    await refresh();
    router.back();
    return null;
  });

  const status = INCIDENT_LABELS[incident.status];
  const footer = incident.status === 'logged'
    ? <Button icon="bell" label="Follow up" accessibilityLabel="Mark this incident as needing follow-up" onPress={() => move('followUp')} disabled={busy} />
    : incident.status === 'followUp'
      ? <Button icon="done" label="Close" accessibilityLabel="Close this incident" onPress={() => move('closed')} disabled={busy} />
      : undefined;

  return (
    <Screen footer={footer}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DetailHeader icon="warning" tint={p.tabIncidents} title={incident.what} subtitle={`${showDate(incident.date)} · ${showTime(incident.time)} · ${child.name}`}>
        <StatusChip tone={incidentTone(p, incident.status, status)} />
      </DetailHeader>
      <SectionLabel icon="info">Details</SectionLabel>
      {incident.place ? <Row icon="location" title="Where" subtitle={incident.place} /> : null}
      <Row icon="person" title="Reported by" subtitle={ROLE_LABELS[incident.reportedBy]} />
      <Row icon="message" title="How you found out" subtitle={LEARNED_LABELS[incident.learnedVia]} />
      {incident.followUpNeeded ? <Row icon="bell" title="Follow-up" subtitle={incident.followUpNote || 'Needed'} /> : null}
      {incident.closedOn ? <Row icon="done" title="Closed" subtitle={showDate(incident.closedOn)} /> : null}
      <View>
        {incident.status === 'logged' ? <Button kind="quiet" icon="done" label="Close" accessibilityLabel="Close this incident without follow-up" onPress={() => move('closed')} disabled={busy} /> : null}
        <Button kind="quiet" icon="edit" label="Edit" accessibilityLabel="Edit the incident details" disabled={busy} onPress={() => router.push({ pathname: '/incident-form', params: { id: incident.id } })} />
        <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this incident" disabled={busy} onPress={remove} />
      </View>
    </Screen>
  );
}
