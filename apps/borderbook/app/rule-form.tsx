import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteRule, saveRule } from '../src/data/repository';
import {
  makeRule, newId, parseWholeNumber, TRAVEL_MODE_LABELS, TRAVEL_MODES, WINDOW_LABELS, WINDOW_TYPES,
  type Rule, type RuleWindow, type TravelMode, type WindowType,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Choice, DateField, Field } from '../src/ui/fields';
import { PlacesField } from '../src/ui/PlaceFields';
import { useFormSave } from '../src/ui/useFormSave';

function buildWindow(type: WindowType, days: string, start: string, end: string): RuleWindow {
  if (type === 'ROLLING') return { type, days: parseWholeNumber(days, 'The window length') };
  if (type === 'FIXED') return { type, start, end };
  return { type };
}

export default function RuleForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, today } = useApp();
  const existing = id ? records.rules.find((r) => r.id === id) : undefined;
  const w = existing?.window;
  const [name, setName] = useState(existing?.name ?? '');
  const [places, setPlaces] = useState<readonly string[]>(existing?.places ?? []);
  const [limit, setLimit] = useState(existing ? String(existing.limitDays) : '');
  const [type, setType] = useState<WindowType>(w?.type ?? 'ROLLING');
  const [days, setDays] = useState(w?.type === 'ROLLING' ? String(w.days) : '');
  const [start, setStart] = useState(w?.type === 'FIXED' ? w.start : today);
  const [end, setEnd] = useState(w?.type === 'FIXED' ? w.end : today);
  const [mode, setMode] = useState<TravelMode>(existing?.travelMode ?? 'BOTH');
  const { error, setError, busy, save } = useFormSave();
  const ruleId = useMemo(() => existing?.id ?? newId('r'), [existing?.id]);

  const submit = () => {
    let rule: Rule;
    try {
      rule = makeRule({ id: ruleId, name, places, limitDays: parseWholeNumber(limit, 'The limit'), window: buildWindow(type, days, start, end), travelMode: mode });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This rule cannot be saved.');
      return;
    }
    void save(async () => { await saveRule(rule); }, 'This rule could not be saved.');
  };

  const remove = async () => {
    if (!existing) return;
    await save(() => deleteRule(existing.id), 'This rule could not be deleted.', () => confirm('Delete this rule?', `"${existing.name}" will be removed. Your trips are not changed.`, 'Delete'));
  };

  return (
    <Screen footer={<Button icon="save" label="Save rule" accessibilityLabel="Save this rule" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Rule name" icon="tag" value={name} onChangeText={setName} maxLength={40} placeholder="A label you choose" help="You set this rule. BorderBook ships none." />
      <PlacesField label="Places counted" values={places} onChange={setPlaces} />
      <Field label="Limit in days" icon="number" value={limit} onChangeText={setLimit} keyboardType="number-pad" maxLength={4} placeholder="Days allowed in the window" help="The figure you were given. Typed by you." />
      <Choice label="Window" options={WINDOW_TYPES} value={type} onChange={setType} labels={WINDOW_LABELS} />
      {type === 'ROLLING' ? (
        <Field label="Window length in days" icon="calendar" value={days} onChangeText={setDays} keyboardType="number-pad" maxLength={4} help="Counts the N days ending today, today included." />
      ) : null}
      {type === 'FIXED' ? (
        <>
          <DateField label="Window starts" value={start} onChange={(v) => { if (v) setStart(v); }} />
          <DateField label="Window ends" value={end} onChange={(v) => { if (v) setEnd(v); }} />
        </>
      ) : null}
      <Choice
        label="Travel days that count"
        options={TRAVEL_MODES}
        value={mode}
        onChange={setMode}
        labels={TRAVEL_MODE_LABELS}
        help="Arrival and departure are the first and last days of a trip."
      />
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this rule" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
