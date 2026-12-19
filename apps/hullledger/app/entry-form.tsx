import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { deleteEntry, saveEntry } from '../src/data/repository';
import {
  DONE_BY, DONE_BY_LABELS, formatHours, formatMoney, hintAnnouncement, isAfter, makeEntry, MAX_TEXT, meterHintFor, meterHintIsWarning,
  meterHintText, meterPoints, meterSuggestion, newId, parseHours, parseMoney, savedAnnouncement, serviceName, spokenText, type DoneBy,
  type MeterHint,
} from '../src/domain';
import { review } from '../src/review';
import { errorText, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { announce, hapticSelection, hapticSuccess } from '../src/ui/haptics';
import { confirmDestructive, decideMeter } from '../src/ui/prompts';
import { MIN_TARGET, soundingText, space, toneColor, useChartTheme } from '../src/ui/theme';


export default function EntryForm() {
  const { p } = useChartTheme();
  const { itemId, id } = useLocalSearchParams<{ itemId: string; id?: string }>();
  const { records, fleet, refresh, today } = useRecords();
  const item = records.items.find((i) => i.id === itemId);
  const existing = id ? records.entries.find((e) => e.id === id) : undefined;
  const meter = fleet.find((v) => v.vessel.id === item?.vesselId)?.meter;

  const [date, setDate] = useState<string | null>(existing?.date ?? today);
  const [hours, setHours] = useState(existing ? formatHours(existing.tenths) : '');
  const [doneBy, setDoneBy] = useState<DoneBy>(existing?.doneBy ?? 'diy');
  const [cost, setCost] = useState(existing ? formatMoney(existing.costMinor) : '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const points = item ? meterPoints(item.vesselId, records.readings, records.entries, records.items) : [];
  const entryKey = existing?.id ?? '__new__';
  const hint = item ? meterHintFor(points, entryKey, date, hours, existing?.meterReset ?? false) : null;
  const hintText = hint ? meterHintText(hint) : '';
  const warn = hint ? meterHintIsWarning(hint) : false;

  // VoiceOver ignores live regions, so a warning that just appeared is spoken explicitly.
  // Runs after every render; hintAnnouncement only returns text when the warning changes.
  const lastHint = useRef<MeterHint | null>(null);
  useEffect(() => {
    const text = hintAnnouncement(lastHint.current, hint);
    lastHint.current = hint;
    if (text) announce(spokenText(text));
  });

  if (!item) {
    return (
      <Screen>
        <Body>This service item is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date the work was done.'); return; }
    if (isAfter(date, today)) { setError('The service date cannot be in the future.'); return; }
    try {
      setSaving(true);
      const entryId = existing?.id ?? newId('svc');
      const tenths = parseHours(hours);
      let meterReset = false;
      if (tenths !== null) {
        const points = meterPoints(item.vesselId, records.readings, records.entries, records.items);
        const decision = await decideMeter(points, { id: entryId, date, tenths }, 'service', existing?.meterReset ?? false);
        if (decision === 'cancel') return;
        meterReset = decision === 'save-reset';
      }
      const entry = makeEntry({ id: entryId, itemId: item.id, date, tenths, meterReset, doneBy, costMinor: parseMoney(cost), note });
      await saveEntry(entry, item.vesselId);
      if (!existing) review.completed();
      hapticSuccess();
      announce(savedAnnouncement('service', Boolean(existing)));
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This service could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const ok = await confirmDestructive('Delete this log entry?', `${serviceName(item)} on ${existing.date} will be removed. This cannot be undone.`, 'Delete');
    if (!ok) return;
    try {
      await deleteEntry(existing.id);
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This entry could not be deleted.'));
    }
  };

  const suggestion = hours.trim() === '' ? meterSuggestion(points, date, entryKey) : null;

  const meterHelp = meter?.display !== null && meter?.display !== undefined
    ? `Optional. Last meter: ${formatHours(meter.display)} h on ${meter.date}.`
    : 'Optional. Needed for engine-hour intervals.';

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'wrench'} label={existing ? 'Save' : 'Log service'} accessibilityLabel={existing ? 'Save changes' : 'Log service'} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{serviceName(item)}</Body>
      <DateField label="Date of work" value={date} onChange={setDate} maximumDate={new Date()} />
      <Field label="Engine hours at service" value={hours} onChangeText={setHours} keyboardType="decimal-pad" placeholder="e.g. 1,234.5" help={meterHelp} maxLength={9} />
      {suggestion ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={spokenText(`Use the meter reading, ${formatHours(suggestion.tenths)} h, from ${suggestion.date}`)}
          onPress={() => {
            setHours(formatHours(suggestion.tenths));
            hapticSelection();
          }}
          style={({ pressed }) => [styles.suggest, { borderColor: p.accent, backgroundColor: pressed ? p.depth : 'transparent' }]}
        >
          <Icon name="gauge" size={16} color={p.accent} />
          <Text style={[styles.suggestText, { color: p.accent }]}>{`Use ${formatHours(suggestion.tenths)} h`}</Text>
        </Pressable>
      ) : null}
      {hint ? (
        <View style={styles.hint} accessible accessibilityLiveRegion="polite" accessibilityLabel={spokenText(hintText)}>
          <Icon name={warn ? 'warning' : 'gauge'} size={16} color={warn ? toneColor(p, 'soon') : p.muted} />
          <Text style={[styles.hintText, { color: warn ? toneColor(p, 'soon') : p.muted }]}>{hintText}</Text>
        </View>
      ) : null}
      <Choice label="Done by" options={DONE_BY} labels={DONE_BY_LABELS} value={doneBy} onChange={setDoneBy} />
      <Field label="Cost" value={cost} onChangeText={setCost} placeholder="Optional, e.g. 185.00" keyboardType="decimal-pad" help="In your own currency. Stored exactly, to the cent." maxLength={14} />
      <Field label="Note" value={note} onChangeText={setNote} placeholder="Yard, parts, oil grade, findings…" multiline maxLength={MAX_TEXT} />
      {existing ? <Button kind="danger" icon="delete" label="Delete entry" accessibilityLabel="Delete this log entry" onPress={() => void remove()} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  hintText: { flexShrink: 1, fontSize: 14, lineHeight: 19 },
  suggest: {
    minHeight: MIN_TARGET,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.m,
    borderWidth: 2,
    borderRadius: 0,
  },
  suggestText: { ...soundingText, fontSize: 16 },
});
