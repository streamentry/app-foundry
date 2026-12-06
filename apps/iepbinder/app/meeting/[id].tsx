import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { deleteMeeting } from '../../src/data/repository';
import { MEETING_LABELS, openCount, ROLE_LABELS } from '../../src/domain/index.ts';
import { shareMeetingPdf } from '../../src/services/report';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, EmptyState, Row, Screen, SectionLabel } from '../../src/ui/components';
import { confirm } from '../../src/ui/confirm';
import { DetailHeader } from '../../src/ui/DetailHeader';
import { plural, showDate } from '../../src/ui/format';
import { ActionRow } from '../../src/ui/rows/ActionRow';
import { useBinderTheme } from '../../src/ui/theme';
import { useActionOps } from '../../src/ui/useActionOps';
import { useRunner } from '../../src/ui/useRunner';

export default function MeetingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { p } = useBinderTheme();
  const { records, today, refresh } = useApp();
  const ops = useActionOps();
  const { message, setMessage, busy, run } = useRunner();
  const meeting = records.meetings.find((m) => m.id === id);
  const child = records.children.find((c) => c.id === meeting?.childId);
  if (!meeting || !child) return <Screen><Body>This meeting is no longer in your binder.</Body></Screen>;

  const remove = () => void run(async () => {
    const ok = await confirm('Delete this meeting?', `Its notes and ${plural(meeting.actions.length, 'action item', 'action items')} are removed. This cannot be undone.`, 'Delete meeting');
    if (!ok) return null;
    await deleteMeeting(meeting.id);
    await refresh();
    router.back();
    return null;
  });

  return (
    <Screen footer={<Button icon="add" label="Add action" accessibilityLabel="Add an action item to this meeting" onPress={() => router.push({ pathname: '/action-form', params: { meetingId: meeting.id } })} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DetailHeader icon="people" tint={p.tabMeetings} title={`${MEETING_LABELS[meeting.type]} meeting`} subtitle={`${showDate(meeting.date)} · ${child.name} · ${openCount(meeting)} open`} />
      <SectionLabel icon="todo">Action items</SectionLabel>
      {ops.error ? <Banner tone="error" text={ops.error} onDismiss={ops.clearError} /> : null}
      {meeting.actions.length === 0 ? <EmptyState icon="todo" title="No action items yet" /> : meeting.actions.map((a) => (
        <ActionRow
          key={a.id}
          item={a}
          today={today}
          onComplete={ops.complete}
          onDrop={(actionId) => router.push({ pathname: '/reason-form', params: { kind: 'drop-action', id: actionId } })}
        />
      ))}
      <SectionLabel icon="people">Who was there</SectionLabel>
      {meeting.attendees.length === 0 ? <Body muted>No one listed.</Body> : meeting.attendees.map((a) => (
        <Row key={a.role} icon="person" title={ROLE_LABELS[a.role]} subtitle={a.name || undefined} />
      ))}
      <SectionLabel icon="note">Notes</SectionLabel>
      <Body muted={!meeting.notes}>{meeting.notes || 'No notes.'}</Body>
      <View>
        <Button kind="quiet" icon="share" label="Share PDF" accessibilityLabel="Share a PDF summary of this meeting" disabled={busy} onPress={() => void run(async () => { await shareMeetingPdf(meeting, child, today); return null; })} />
        <Button kind="quiet" icon="edit" label="Edit" accessibilityLabel="Edit the meeting details" disabled={busy} onPress={() => router.push({ pathname: '/meeting-form', params: { id: meeting.id } })} />
        <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this meeting and its action items" disabled={busy} onPress={remove} />
      </View>
    </Screen>
  );
}
