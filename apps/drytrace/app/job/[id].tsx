import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { saveJob } from '../../src/data/repository';
import { closeJob, describeDay, describeProgress, equipmentTotals, reopenJob, type JobSummary } from '../../src/domain/drying';
import { EQUIPMENT_LABELS, type Equipment } from '../../src/domain/model';
import { shareEquipmentCSV, shareReadingsCSV } from '../../src/services/files';
import { shareJobReport } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, Column, FOOTER_SPACE, HeaderLink, Screen, ScreenFooter, SectionLabel, TitleBlock } from '../../src/ui/components';
import { EquipmentRow } from '../../src/ui/EquipmentRow';
import { hapticSuccess } from '../../src/ui/haptics';
import { RoomCard } from '../../src/ui/RoomCard';
import { space } from '../../src/ui/theme';

type Item =
  | { readonly kind: 'head' }
  | { readonly kind: 'room'; readonly index: number }
  | { readonly kind: 'addRoom' }
  | { readonly kind: 'equipHead' }
  | { readonly kind: 'equip'; readonly item: Equipment }
  | { readonly kind: 'foot' };

function buildItems(summary: JobSummary): readonly Item[] {
  return [
    { kind: 'head' },
    ...summary.rooms.map((_, index) => ({ kind: 'room' as const, index })),
    { kind: 'addRoom' },
    { kind: 'equipHead' },
    ...[...summary.equipment].sort((a, b) => a.placedOn.localeCompare(b.placedOn)).map((item) => ({ kind: 'equip' as const, item })),
    { kind: 'foot' },
  ];
}

const keyOf = (item: Item): string => (item.kind === 'room' ? `room-${item.index}` : item.kind === 'equip' ? item.item.id : item.kind);

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, today, refresh } = useRecords();
  const insets = useSafeAreaInsets();
  const summary = summaries.find((s) => s.job.id === id);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!summary) {
    return (
      <Screen>
        <Body>This job is no longer in your records.</Body>
        <Button kind="quiet" label="Back to jobs" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  const { job } = summary;
  const closed = job.closedOn !== null;

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const finishClose = (early: boolean) => void run(async () => {
    await saveJob(closeJob(summary, today, early));
    hapticSuccess();
    await refresh();
    return 'Job closed. You can still export the drying log or reopen the job.';
  });

  const confirmClose = () => {
    if (summary.aboveGoal === 0) {
      Alert.alert('Close this job?', 'Every point is at its goal. You can reopen the job later.', [
        { text: 'Cancel', style: 'cancel' }, { text: 'Close job', onPress: () => finishClose(false) },
      ]);
      return;
    }
    Alert.alert(
      'Close with points above goal?',
      `${summary.aboveGoal} of ${summary.pointCount} ${summary.pointCount === 1 ? 'point is' : 'points are'} not at goal. The log will say the job was closed early. You can reopen it later.`,
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Close early', style: 'destructive', onPress: () => finishClose(true) }],
    );
  };

  const reopen = () => Alert.alert('Reopen this job?', 'It will return to your active jobs and daily readings can continue.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reopen', onPress: () => void run(async () => { await saveJob(reopenJob(job)); await refresh(); return 'Job reopened.'; }) },
  ]);

  const totals = equipmentTotals(summary.equipment, today)
    .map((t) => `${EQUIPMENT_LABELS[t.kind]}: ${t.units} ${t.units === 1 ? 'unit' : 'units'}, ${t.days} equipment-days`).join('. ');
  const roomName = (roomId: string | null) => summary.rooms.find((r) => r.room.id === roomId)?.room.name ?? null;

  const render = (item: Item) => {
    switch (item.kind) {
      case 'head': return (
        <>
          <TitleBlock
            eyebrow={`Loss ${job.lossDate}`}
            title={job.name}
            note={[job.address, [job.categoryLabel, job.classLabel].filter(Boolean).join(' · ')].filter(Boolean).join('\n')}
            right={<HeaderLink label="Edit" accessibilityLabel={`Edit job ${job.name}`} onPress={() => router.push({ pathname: '/job-form', params: { id: job.id } })} />}
          />
          {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
          <Body>{describeDay(summary)}. {describeProgress(summary)}.</Body>
          {closed ? <Body muted>{`Closed ${job.closedOn}${job.closedEarly ? ' early, with points above goal' : ''}.`}</Body> : null}
          {job.notes ? <Body muted>{job.notes}</Body> : null}
          <SectionLabel>Rooms</SectionLabel>
        </>
      );
      case 'room': {
        const r = summary.rooms[item.index];
        if (!r) return null;
        return (
          <RoomCard
            summary={r}
            onOpenPoint={(pointId) => router.push({ pathname: '/point/[id]', params: { id: pointId } })}
            onEditRoom={() => router.push({ pathname: '/room-form', params: { jobId: job.id, id: r.room.id } })}
            onAddPoint={() => router.push({ pathname: '/point-form', params: { jobId: job.id, roomId: r.room.id } })}
          />
        );
      }
      case 'addRoom': return <Button kind="quiet" label={summary.rooms.length ? 'Add a room' : 'Add your first room'} onPress={() => router.push({ pathname: '/room-form', params: { jobId: job.id } })} />;
      case 'equipHead': return (
        <>
          <SectionLabel>Equipment</SectionLabel>
          {summary.equipment.length === 0 ? <Body muted>No equipment placed yet.</Body> : <Body muted>{totals}</Body>}
          <Button kind="quiet" label="Place equipment" onPress={() => router.push({ pathname: '/equipment-form', params: { jobId: job.id } })} />
        </>
      );
      case 'equip': return (
        <EquipmentRow
          item={item.item}
          roomName={roomName(item.item.roomId)}
          today={today}
          onPress={() => router.push({ pathname: '/equipment-form', params: { jobId: job.id, id: item.item.id } })}
        />
      );
      case 'foot': return (
        <>
          <SectionLabel>Drying log</SectionLabel>
          <Body muted>Share the log with an adjuster or keep it for your files. Files are created only when you tap, and you choose where they go.</Body>
          <Button kind="quiet" label="Share PDF" hint="Shares the drying log as a PDF" disabled={busy} onPress={() => void run(async () => { await shareJobReport(job.id); return null; })} />
          <Button kind="quiet" label="Share readings (CSV)" disabled={busy} onPress={() => void run(async () => `Exported ${await shareReadingsCSV(job.id)} readings.`)} />
          <Button kind="quiet" label="Share equipment (CSV)" disabled={busy} onPress={() => void run(async () => `Exported ${await shareEquipmentCSV(job.id)} units.`)} />
          <SectionLabel>{closed ? 'Reopen' : 'Finish'}</SectionLabel>
          {closed
            ? <Button kind="quiet" label="Reopen job" disabled={busy} onPress={reopen} />
            : <Button kind="quiet" label="Close job" disabled={busy} onPress={confirmClose} hint="Closes the job; asks first if points are above goal" />}
        </>
      );
    }
  };

  const canRead = !closed && summary.pointCount > 0;
  return (
    <>
      <FlashList
        data={buildItems(summary)}
        renderItem={({ item }) => <Column>{render(item)}</Column>}
        keyExtractor={keyOf}
        getItemType={(item) => item.kind}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: (closed ? 40 : FOOTER_SPACE) + insets.bottom }}
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
      />
      {closed ? null : (
        <ScreenFooter
          footer={
            <Button
              label={canRead ? "Take today's readings" : 'Add a moisture point to start'}
              disabled={!canRead}
              onPress={() => router.push({ pathname: '/readings', params: { jobId: job.id } })}
            />
          }
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
