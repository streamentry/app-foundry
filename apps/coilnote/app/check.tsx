import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { saveVisit } from '../src/data/repository';
import { computeResults, visitsFor } from '../src/domain/calc';
import { EMPTY_READING_TEXT, parseAdded, parseReadingText, type ReadingText } from '../src/domain/input';
import { ADDED_UNITS, NO_TARGETS, makeVisit, newId, type AddedUnit, type ReadingKey } from '../src/domain/model';
import { UNIT_LABEL } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Baseline } from '../src/ui/Baseline';
import { Banner, Body, Button, PanelHeader, Screen, SectionLabel } from '../src/ui/components';
import { Choice, DateField, DoneAccessory, Field, NumberField } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';
import { ReadingPanels } from '../src/ui/ReadingPanels';

const ADDED_LABELS: Readonly<Record<AddedUnit, string>> = { oz: 'oz', g: 'g' };

export default function Check() {
  const { equipmentId } = useLocalSearchParams<{ equipmentId?: string }>();
  const { equipment, visits, unit, refresh, today } = useRecords();
  const { width, fontScale } = useWindowDimensions();
  const target = equipment.find((e) => e.id === equipmentId);
  const [text, setText] = useState<ReadingText>(EMPTY_READING_TEXT);
  const [addedText, setAddedText] = useState('');
  const [addedUnit, setAddedUnit] = useState<AddedUnit>('oz');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = useMemo(() => parseReadingText(text, unit), [text, unit]);
  const results = useMemo(() => computeResults(parsed.reading, target?.targets ?? NO_TARGETS, unit), [parsed.reading, target, unit]);
  const added = parseAdded(addedText);

  if (!target) {
    return <Screen><Banner tone="error" text="This unit could not be found. Go back and choose a unit." /></Screen>;
  }
  const previous = visitsFor(target.id, visits)[0];
  const canSave = parsed.canSave && added.error === null && !saving;

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      await saveVisit(makeVisit({
        id: newId('v'), equipmentId: target.id, visitedOn: date, reading: parsed.reading,
        addedTenths: added.tenths, addedUnit, notes, targets: target.targets,
      }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This check could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save check" onPress={save} disabled={!canSave} hint={canSave ? undefined : 'Enter at least one valid temperature first'} />}>
      <DoneAccessory />
      <PanelHeader reference={target.site || 'No site'} title={target.name} note="Use your gauge's saturation reading and the equipment manufacturer's targets." />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {previous ? <Baseline equipmentName={target.name} unit={unit} visit={previous} /> : null}
      <ReadingPanels
        text={text} parsed={parsed} results={results} unit={unit} sideBySide={width >= 700 && fontScale < 1.3}
        onChange={(key: ReadingKey, value) => setText((prev) => ({ ...prev, [key]: value }))}
      />
      <SectionLabel>Optional</SectionLabel>
      <NumberField label="Outdoor ambient temp" value={text.ambient} onChangeText={(v) => setText((prev) => ({ ...prev, ambient: v }))}
        error={parsed.errors.ambient} unit={UNIT_LABEL[unit]} />
      <NumberField label="Refrigerant added" value={addedText} onChangeText={setAddedText} error={added.error} unit={addedUnit} />
      <Choice label="Refrigerant unit" options={ADDED_UNITS} value={addedUnit} onChange={setAddedUnit} labels={ADDED_LABELS} />
      <DateField label="Visit date" value={date} onChange={setDate} maximumDate={new Date()} />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="What you found or did" multiline maxLength={500} />
      <Body muted>CoilNote does arithmetic on what you enter. It does not suggest a charge or a diagnosis. Temperatures are entered in {UNIT_LABEL[unit]}; change units in Settings.</Body>
    </Screen>
  );
}
