import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteFinding, saveFinding } from '../../src/data/repository';
import {
  closeFinding, dateKey, daysBetween, isOpen, makeFinding, PRIORITIES, PRIORITY_LABELS, type Priority,
} from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen, SectionLabel } from '../../src/ui/components';
import { ToggleRow } from '../../src/ui/controls';
import { hapticSuccess } from '../../src/ui/haptics';

export default function FindingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { findings, units, buildings, refresh } = useRecords();
  const finding = findings.find((f) => f.id === id);
  const [description, setDescription] = useState(finding?.description ?? '');
  const [priority, setPriority] = useState<Priority>(finding?.priority ?? 'med');
  const [redTagged, setRedTagged] = useState(finding?.redTagged ?? false);
  const [closedOn, setClosedOn] = useState<string | null>(dateKey(new Date()));
  const [resolution, setResolution] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!finding) {
    return (
      <Screen>
        <Body>This finding is no longer in your records.</Body>
        <Button kind="quiet" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const open = isOpen(finding);
  const unit = units.find((u) => u.id === finding.unitId);
  const building = buildings.find((b) => b.id === finding.buildingId);

  const commit = async (next: () => ReturnType<typeof makeFinding>) => {
    setError(null);
    try {
      setSaving(true);
      await saveFinding(next());
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This finding could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const saveEdits = () => commit(() => makeFinding({ ...finding, description, priority, redTagged }));
  const close = () => {
    if (!closedOn) { setError('Choose the date it was closed.'); return; }
    if (daysBetween(dateKey(new Date()), closedOn) > 0) { setError('The close date cannot be in the future.'); return; }
    return commit(() => closeFinding(makeFinding({ ...finding, description, priority, redTagged }), closedOn, resolution));
  };

  const remove = () => Alert.alert('Delete this finding?', 'It is removed from the history as well. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete finding', style: 'destructive', onPress: async () => {
        try {
          await deleteFinding(finding.id);
          await refresh();
          router.back();
        } catch (e: unknown) {
          setError(e instanceof Error ? e.message : 'This finding could not be deleted.');
        }
      },
    },
  ]);

  if (!open) {
    return (
      <Screen>
        <Body muted>{`${building?.name ?? 'Building'} · ${unit?.designation ?? 'Unit'}`}</Body>
        <Banner text={`CLOSED ${finding.closedOn}. Closed findings stay in the history.`} />
        <SectionLabel>Finding</SectionLabel>
        <Body>{finding.description}</Body>
        <Body muted>{`${PRIORITY_LABELS[finding.priority]} priority · opened ${finding.openedOn}${finding.redTagged ? ' · red-tagged / out of service (as recorded)' : ''}`}</Body>
        <SectionLabel>Resolution</SectionLabel>
        <Body>{finding.resolution}</Body>
        <Button kind="danger" label="Delete this finding" onPress={remove} />
      </Screen>
    );
  }

  return (
    <Screen footer={<Button label="Save changes" onPress={saveEdits} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${building?.name ?? 'Building'} · ${unit?.designation ?? 'Unit'} · OPEN since ${finding.openedOn}`}</Body>
      <Field label="Finding" value={description} onChangeText={setDescription} multiline maxLength={500} />
      <Choice label="Priority" options={PRIORITIES} labels={PRIORITY_LABELS} value={priority} onChange={setPriority} />
      <ToggleRow label="Red-tagged / out of service" value={redTagged} onChange={setRedTagged}
        help="Recorded as you describe it. HoistLog does not decide whether a unit is safe." />
      <SectionLabel>Close this finding</SectionLabel>
      <DateField label="Closed on" value={closedOn} onChange={setClosedOn} maximumDate={new Date()} />
      <Field label="Resolution" value={resolution} onChangeText={setResolution} placeholder="What was done to resolve it" multiline maxLength={500} />
      <Button kind="quiet" label="Close finding" hint="Keeps it in history with the date and resolution" onPress={close} disabled={saving} />
      <Button kind="danger" label="Delete this finding" onPress={remove} />
    </Screen>
  );
}
