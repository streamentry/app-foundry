import { useState } from 'react';
import { Alert, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  allowanceFraction, allowanceSummary, deviceDecimalSeparator, findLine, findRoom, formatMinorForEdit, lineAllowanceLabel, localizeNumberText,
  overageFormula, parseSelectionFields, setSelection, type Line,
} from '../src/domain/index.ts';
import { useBid, useRecords } from '../src/state/AppState';
import { Banner, Button, DateField, Field, PageHeader, Screen } from '../src/ui/components';
import { Gauge } from '../src/ui/display';
import { money } from '../src/ui/format';
import { hapticSuccess } from '../src/ui/haptics';
import { fonts, space, tabular, useWalkTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

const SEP = deviceDecimalSeparator();

/** The client's choice for an allowance line. The gauge and the overage in words update as the price is typed. */
export default function SelectionForm() {
  const { p } = useWalkTheme();
  const { bidId, roomId, lineId } = useLocalSearchParams<{ bidId: string; roomId: string; lineId: string }>();
  const entry = useBid(bidId);
  const { commit, today } = useRecords();
  const room = entry ? findRoom(entry.bid, roomId) : null;
  const line = room ? findLine(room, lineId) : null;
  const [item, setItem] = useState(line?.selection?.item ?? '');
  const [actual, setActual] = useState(line?.selection ? formatMinorForEdit(line.selection.actualMinor, SEP) : '');
  const [on, setOn] = useState(line?.selection?.selectedOn ?? today);
  const { message, busy, run } = useRunner();
  const currency = entry?.bid.currency ?? 'USD';

  let preview: Line | null = null;
  if (line && line.allowanceMinor !== null) {
    try { preview = { ...line, selection: parseSelectionFields(item || 'Choice', actual, on, SEP) }; } catch { preview = null; }
  }
  const shown = preview ?? line;
  const summary = shown ? allowanceSummary([shown]) : null;

  const save = () => void run(async () => {
    if (!entry || !room || !line) throw new RangeError('That line no longer exists');
    await commit(setSelection(entry.bid, room.id, line.id, parseSelectionFields(item, actual, on, SEP)));
    hapticSuccess();
    router.back();
    return null;
  });

  const clear = () => {
    if (!entry || !room || !line) return;
    Alert.alert('Clear this choice?', 'The allowance goes back to "not chosen yet".', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => void run(async () => { await commit(setSelection(entry.bid, room.id, line.id, null)); router.back(); return null; }) },
    ]);
  };

  return (
    <Screen footer={<Button icon="save" label="Save choice" accessibilityLabel="Save the client's choice" onPress={save} disabled={busy || !line} />}>
      <PageHeader icon="cart" reference={room ? room.name.toUpperCase() : 'CHOICE'} title={line?.description ?? 'Client choice'} />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      {line && summary ? (
        <>
          <Text style={[styles.allowance, tabular, { color: p.ink }]}>{`Allowance ${money(line.allowanceMinor ?? 0, currency)}`}</Text>
          <Gauge fraction={allowanceFraction(summary)} state={summary.state} label={shown ? lineAllowanceLabel(shown, currency) : ''} />
          {preview?.selection && line.allowanceMinor !== null ? (
            <Text style={[styles.formula, tabular, { color: p.muted }]}>{overageFormula(line.allowanceMinor, preview.selection.actualMinor)}</Text>
          ) : null}
        </>
      ) : null}
      <Field icon="cart" label="Chosen item" value={item} onChangeText={setItem} maxLength={100} placeholder="What the client picked" />
      <Field icon="money" label="Actual price" value={actual} onChangeText={setActual} keyboardType="decimal-pad" maxLength={14}
        placeholder={localizeNumberText('0.00', SEP)} />
      <DateField label="Chosen on" value={on} onChange={setOn} />
      {line?.selection ? <Button kind="danger" icon="close" label="Clear choice" accessibilityLabel="Clear this choice" onPress={clear} disabled={busy} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  allowance: { fontFamily: fonts.serif, fontSize: 24, fontWeight: '700', marginBottom: space.s },
  formula: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.s, marginBottom: space.l },
});
