import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { saveQuote } from '../src/data/repository';
import {
  areaText, copyRoom, editDraft, emptyRoomFields, localizeNumberText, MAX_ROOMS, newId, parseRoomFields, previewRoom, quoteTotals,
  ROOM_CHECK_TEXT, roomFieldsChanged, roomFigures, surfaceChecks, roomSavedAnnouncement, roomToFields, UNIT_LABELS, type RoomFields,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { ask } from '../src/ui/dialogs';
import { money } from '../src/ui/format';
import { hapticSuccess } from '../src/ui/haptics';
import { Field, MeasureField } from '../src/ui/inputs';
import { RoomPictogram } from '../src/ui/RoomPictogram';
import { OpeningFieldsList, StarterChips, SurfaceFields } from '../src/ui/RoomFormParts';
import { fonts, space, tabular, useBidTheme } from '../src/ui/theme';

export default function RoomForm() {
  const { p } = useBidTheme();
  const { quoteId, roomId } = useLocalSearchParams<{ quoteId: string; roomId?: string }>();
  const { quotes, settings, sep, refresh } = useRecords();
  const quote = quotes.find((q) => q.id === quoteId);
  const existing = quote?.rooms.find((r) => r.id === roomId);
  const [start] = useState<RoomFields>(() => (existing ? roomToFields(existing, sep) : emptyRoomFields(newId('room'), '', settings.defaultCoats)));
  const [f, setF] = useState<RoomFields | null>(start);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** Blocks leaving with unsaved changes. `disablePrevention` lets an intentional save or delete through. */
  const disablePrevention = usePreventRemove(!!f && roomFieldsChanged(start, f), ({ repeat }) => {
    void ask('Discard changes?', 'Your changes to this room are not saved.', 'Discard').then((discard) => {
      if (!discard) return;
      disablePrevention();
      repeat();
    });
  });
  if (!quote || !f) return <Screen><Body>This quote no longer exists.</Body></Screen>;
  if (quote.status !== 'draft') return <Screen><Body>Only a draft can be edited. Duplicate the quote to change it.</Body></Screen>;
  const set = (patch: Partial<RoomFields>) => setF((v) => (v ? { ...v, ...patch } : v));
  const u = UNIT_LABELS[quote.unit];
  const live = previewRoom(f, sep);
  const ph = (t: string) => localizeNumberText(t, sep);
  const checks = live ? surfaceChecks(f.surfaces, live, quote.laborMode) : [];

  const persist = async (rooms: typeof quote.rooms): Promise<typeof quote> => {
    const next = editDraft(quote, { rooms });
    await saveQuote(next);
    hapticSuccess();
    await refresh();
    disablePrevention();
    router.back();
    return next;
  };

  const submit = async () => {
    setError(null);
    setSaving(true);
    try {
      const room = parseRoomFields(f, sep);
      if (!existing && quote.rooms.length >= MAX_ROOMS) throw new RangeError(`A quote holds at most ${MAX_ROOMS} rooms`);
      const saved = await persist(existing ? quote.rooms.map((r) => (r.id === room.id ? room : r)) : [...quote.rooms, room]);
      AccessibilityInfo.announceForAccessibility(roomSavedAnnouncement(
        room.name, areaText(roomFigures(room).paintableH, quote.unit, sep), money(quoteTotals(saved).totalMinor, quote.currency),
      ));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing || !(await ask(`Delete ${existing.name}?`, 'The room and its measurements are removed from this draft.', 'Delete'))) return;
    try { await persist(quote.rooms.filter((r) => r.id !== existing.id)); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'This could not be deleted.'); }
  };

  /** Copies the saved room (not unsaved edits) and inserts the copy right after the original. */
  const copy = async () => {
    if (!existing) return;
    setError(null);
    if (quote.rooms.length >= MAX_ROOMS) { setError(`A quote holds at most ${MAX_ROOMS} rooms`); return; }
    if (roomFieldsChanged(start, f) && !(await ask('Copy saved room?', 'The copy uses the saved measurements. Your unsaved changes are not copied.', 'Copy', false))) return;
    setSaving(true);
    try {
      const dup = copyRoom(existing, newId('room'), quote.rooms.map((r) => r.name), quote.rooms.length);
      const at = quote.rooms.findIndex((r) => r.id === existing.id);
      const saved = await persist([...quote.rooms.slice(0, at + 1), dup, ...quote.rooms.slice(at + 1)]);
      AccessibilityInfo.announceForAccessibility(roomSavedAnnouncement(
        dup.name, areaText(roomFigures(dup).paintableH, quote.unit, sep), money(quoteTotals(saved).totalMinor, quote.currency),
      ));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be copied.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save room" icon="save" onPress={submit} disabled={saving} />}>
      <View accessible accessibilityLabel={live ? `Paintable area ${areaText(live.paintableH, quote.unit, sep)}` : 'Enter length, width and height'} style={[styles.live, { backgroundColor: p.well }]}>
        <RoomPictogram walls={f.surfaces.walls.on} ceiling={f.surfaces.ceiling.on} size={64} />
        <View>
          <Text style={[styles.liveLabel, { color: p.muted }]}>PAINTABLE AREA</Text>
          <Text style={[styles.liveFigure, tabular, { color: p.ink }]}>{live ? areaText(live.paintableH, quote.unit, sep) : '—'}</Text>
        </View>
      </View>
      {checks.map((check) => (
        <View key={check} accessible accessibilityLabel={`Warning: ${ROOM_CHECK_TEXT[check]}`} style={styles.check}>
          <Icon name="warning" size={18} color={p.sent} />
          <Text style={[styles.checkText, { color: p.ink }]}>{ROOM_CHECK_TEXT[check]}</Text>
        </View>
      ))}
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Room name" icon="home" value={f.name} onChangeText={(name) => set({ name })} placeholder="Living room" maxLength={80} />
      <StarterChips name={f.name} onPick={(name) => set({ name })} />
      <View style={styles.dims}>
        <MeasureField label="Length" unit={u.length} value={f.length} onChangeText={(length) => set({ length })} placeholder={ph('0.0')} />
        <MeasureField label="Width" unit={u.length} value={f.width} onChangeText={(width) => set({ width })} placeholder={ph('0.0')} />
        <MeasureField label="Height" unit={u.length} value={f.height} onChangeText={(height) => set({ height })} placeholder={ph('0.0')} />
      </View>
      {quote.laborMode ? (
        <Field label="Labor time (hours)" icon="timer" value={f.labor} onChangeText={(labor) => set({ labor })} placeholder="1:30 or 1.5" maxLength={8} />
      ) : null}
      <SurfaceFields f={f} set={set} unit={quote.unit} laborMode={quote.laborMode} />
      <OpeningFieldsList f={f} set={set} unit={quote.unit} />
      {existing ? <Button kind="quiet" label="Copy room" icon="addCircle" onPress={() => void copy()} disabled={saving} /> : null}
      {existing ? <Button kind="danger" label="Delete room" icon="delete" onPress={() => void remove()} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  live: { flexDirection: 'row', alignItems: 'center', gap: space.l, borderRadius: 14, padding: space.l, marginBottom: space.l },
  liveLabel: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  liveFigure: { fontFamily: fonts.heading, fontSize: 28, fontWeight: '700' },
  dims: { flexDirection: 'row', gap: space.s, marginBottom: space.l },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  checkText: { flex: 1, fontFamily: fonts.body, fontSize: 15 },
});
