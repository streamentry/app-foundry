import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CATEGORIES, CATEGORY_LABELS, deviceDecimalSeparator, findLine, findRoom, lineToFields, localizeNumberText, parseLineFields, previewLine, previewLineFormula,
  removeLine, upsertLine, wouldDropSelection, type LineFields,
} from '../src/domain/index.ts';
import { useBid, useRecords } from '../src/state/AppState';
import { Banner, Button, Choice, Field, PageHeader, Screen, Toggle } from '../src/ui/components';
import { money } from '../src/ui/format';
import { hapticSuccess } from '../src/ui/haptics';
import { fonts, space, tabular, useWalkTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

const SEP = deviceDecimalSeparator();

const blank = (): LineFields => ({
  id: `line_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
  description: '', category: 'other', qty: '1', unit: '', cost: '', isAllowance: false, allowance: '',
});

/** Add or edit one line: description, category, quantity, unit cost and an optional allowance. */
export default function LineForm() {
  const { p } = useWalkTheme();
  const { bidId, roomId, lineId } = useLocalSearchParams<{ bidId: string; roomId: string; lineId?: string }>();
  const entry = useBid(bidId);
  const { commit } = useRecords();
  const room = entry ? findRoom(entry.bid, roomId) : null;
  const existing = room && lineId ? findLine(room, lineId) : null;
  const [f, setF] = useState<LineFields>(() => (existing ? lineToFields(existing, SEP) : blank()));
  const { message, busy, run } = useRunner();
  const set = (patch: Partial<LineFields>) => setF((prev) => ({ ...prev, ...patch }));
  const currency = entry?.bid.currency ?? 'USD';
  const total = previewLine(f, SEP);
  const formula = previewLineFormula(f, SEP);

  const persist = (dropSelection: boolean) => void run(async () => {
    if (!entry || !room) throw new RangeError('That room no longer exists');
    const line = parseLineFields(f, existing?.selection ?? null, SEP);
    await commit(upsertLine(entry.bid, room.id, line, { dropSelection }));
    hapticSuccess();
    router.back();
    return null;
  });

  const save = () => {
    if (!entry || !room || !existing?.selection) return persist(false);
    let line;
    try {
      line = parseLineFields(f, existing.selection, SEP);
    } catch {
      return persist(false);
    }
    if (!wouldDropSelection(entry.bid, room.id, line)) return persist(false);
    Alert.alert('Remove selection?', `${existing.selection.item} will be cleared from this line.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => persist(true) },
    ]);
  };

  const remove = () => {
    if (!entry || !room || !existing) return;
    Alert.alert('Delete this line?', `${existing.description} will be removed from ${room.name}.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void run(async () => { await commit(removeLine(entry.bid, room.id, existing.id)); router.back(); return null; }) },
    ]);
  };

  return (
    <Screen footer={<Button icon="save" label="Save line" accessibilityLabel="Save this line" onPress={save} disabled={busy || !room} />}>
      <PageHeader icon="receipt" reference={room ? room.name.toUpperCase() : 'LINE'} title={total === null ? 'Line total' : money(total, currency)} />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Field icon="edit" label="Description" value={f.description} onChangeText={(description) => set({ description })} maxLength={100} placeholder="What is being done or supplied" />
      <Choice label="Category" options={CATEGORIES} value={f.category} onChange={(category) => set({ category })} labels={CATEGORY_LABELS} />
      <View style={styles.pair}>
        <View style={styles.half}>
          <Field icon="number" label="Quantity" value={f.qty} onChangeText={(qty) => set({ qty })} keyboardType="decimal-pad" maxLength={9} placeholder="1" />
        </View>
        <View style={styles.half}>
          <Field icon="tag" label="Unit" value={f.unit} onChangeText={(unit) => set({ unit })} maxLength={20} placeholder="ea, hr, sq ft" />
        </View>
      </View>
      <Field icon="money" label="Unit cost" value={f.cost} onChangeText={(cost) => set({ cost })} keyboardType="decimal-pad" maxLength={14}
        placeholder={localizeNumberText('0.00', SEP)} />
      {formula ? <Text style={[styles.formula, tabular, { color: p.muted }]}>{formula}</Text> : null}
      <Toggle label="Allowance" value={f.isAllowance} onChange={(isAllowance) => set({ isAllowance })}
        help="The client picks the item later. Its price is measured against this amount." />
      {f.isAllowance ? (
        <Field icon="coins" label="Allowance amount" value={f.allowance} onChangeText={(allowance) => set({ allowance })} keyboardType="decimal-pad" maxLength={14}
          placeholder={localizeNumberText('0.00', SEP)} help="Blank uses the line total." />
      ) : null}
      {existing ? <Button kind="danger" icon="delete" label="Delete line" accessibilityLabel="Delete this line" onPress={remove} disabled={busy} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: space.m },
  half: { flex: 1 },
  formula: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: -space.s, marginBottom: space.l },
});
