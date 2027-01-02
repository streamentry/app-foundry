import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteFinding, saveFinding } from '../../src/data/repository';
import {
  closeFinding, dateKey, daysBetween, isOpen, makeFinding, PRIORITIES, type Priority,
} from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { localizeError, t } from '../../src/i18n';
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
        <Body>{t.common.findingGone}</Body>
        <Button kind="quiet" label={t.common.close} icon="close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const open = isOpen(finding);
  const unit = units.find((u) => u.id === finding.unitId);
  const building = buildings.find((b) => b.id === finding.buildingId);
  const place = t.finding.place(building?.name ?? t.common.buildingWord, unit?.designation ?? t.common.unitWord);

  const commit = async (next: () => ReturnType<typeof makeFinding>) => {
    setError(null);
    try {
      setSaving(true);
      await saveFinding(next());
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? localizeError(e.message, t) : t.finding.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const saveEdits = () => commit(() => makeFinding({ ...finding, description, priority, redTagged }));
  const close = () => {
    if (!closedOn) { setError(t.finding.chooseCloseDate); return; }
    if (daysBetween(dateKey(new Date()), closedOn) > 0) { setError(t.finding.closeDateFuture); return; }
    return commit(() => closeFinding(makeFinding({ ...finding, description, priority, redTagged }), closedOn, resolution));
  };

  const remove = () => Alert.alert(t.finding.deleteTitle, t.finding.deleteBody, [
    { text: t.common.cancel, style: 'cancel' },
    {
      text: t.finding.deleteAction, style: 'destructive', onPress: async () => {
        try {
          await deleteFinding(finding.id);
          await refresh();
          router.back();
        } catch (e: unknown) {
          setError(e instanceof Error ? localizeError(e.message, t) : t.finding.deleteFailed);
        }
      },
    },
  ]);

  if (!open) {
    return (
      <Screen>
        <Body muted>{place}</Body>
        <Banner text={t.finding.closedBanner(finding.closedOn ?? '')} />
        <SectionLabel>{t.finding.sectionFinding}</SectionLabel>
        <Body>{finding.description}</Body>
        <Body muted>{t.finding.closedMeta(t.priorities[finding.priority], finding.openedOn, finding.redTagged)}</Body>
        <SectionLabel>{t.finding.sectionResolution}</SectionLabel>
        <Body>{finding.resolution}</Body>
        <Button kind="danger" label={t.finding.deleteThis} icon="delete" onPress={remove} />
      </Screen>
    );
  }

  return (
    <Screen footer={<Button label={t.common.saveChanges} icon="save" onPress={saveEdits} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{t.finding.openLine(building?.name ?? t.common.buildingWord, unit?.designation ?? t.common.unitWord, finding.openedOn)}</Body>
      <Field label={t.finding.fieldFinding} value={description} onChangeText={setDescription} multiline maxLength={500} />
      <Choice label={t.finding.fieldPriority} options={PRIORITIES} labels={t.priorities} value={priority} onChange={setPriority} />
      <ToggleRow label={t.finding.redTaggedToggle} value={redTagged} onChange={setRedTagged}
        help={t.finding.redTaggedHelp} />
      <SectionLabel>{t.finding.sectionClose}</SectionLabel>
      <DateField label={t.finding.fieldClosedOn} value={closedOn} onChange={setClosedOn} maximumDate={new Date()} />
      <Field label={t.finding.fieldResolution} value={resolution} onChangeText={setResolution} placeholder={t.finding.resolutionPlaceholder} multiline maxLength={500} />
      <Button kind="quiet" label={t.finding.closeFinding} icon="done" hint={t.finding.closeFindingHint} onPress={close} disabled={saving} />
      <Button kind="danger" label={t.finding.deleteThis} icon="delete" onPress={remove} />
    </Screen>
  );
}
