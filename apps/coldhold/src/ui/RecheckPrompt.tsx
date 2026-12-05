import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatClock } from '../domain/dates.ts';
import { RECHECK_MINUTES, STATUS_WORDS, type Reading } from '../domain/readings.ts';
import type { TempScale } from '../domain/temperature.ts';
import { showTemp } from './numbers.ts';
import { scheduleRecheck, type RecheckResult } from '../services/reminders.ts';
import { Banner, Body, Button, StatusTag } from './components';
import { fonts, space, tabular, useHoldTheme } from './theme.ts';

const RESULT_TEXT: Readonly<Record<RecheckResult, string>> = {
  scheduled: 'Reminder set.',
  denied: 'Notifications are off for ColdHold, so no reminder was set. Use your own timer, then log the recheck.',
  failed: 'The reminder could not be set. Use your own timer, then log the recheck.',
};

/** After an out-of-range reading is saved: offer a local reminder, and say the unit stays OUT OF RANGE until rechecked. */
export function RecheckPrompt({ reading, unitName, scale, onDone }: { reading: Reading; unitName: string; scale: TempScale; onDone: () => void }) {
  const { p } = useHoldTheme();
  const [result, setResult] = useState<RecheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const remind = async () => {
    setBusy(true);
    setResult(await scheduleRecheck(reading, unitName));
    setBusy(false);
  };
  return (
    <View>
      <View style={[styles.card, { borderColor: p.out, backgroundColor: p.panel }]}>
        <StatusTag status="out" word={STATUS_WORDS[reading.status].toUpperCase()} />
        <Text style={[styles.value, tabular, { color: p.out }]}>{showTemp(reading.tenths, scale)}</Text>
        <Body>{unitName} at {formatClock(reading.takenAt)}. Action saved: {reading.action}.</Body>
        <Body muted>The unit stays OUT OF RANGE on the board until a reading inside the limits is logged as the recheck.</Body>
      </View>
      {result ? <Banner tone={result === 'scheduled' ? 'info' : 'error'} text={result === 'scheduled'
        ? `Reminder set for ${formatClock(Math.max(Date.now(), reading.takenAt + RECHECK_MINUTES * 60_000))}.` : RESULT_TEXT[result]} /> : null}
      <Button label={`Recheck in ${RECHECK_MINUTES} min`} disabled={busy || result === 'scheduled'} onPress={() => void remind()}
        hint="Sets a local reminder on this device" />
      <Button kind="quiet" label="Done" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 2, borderRadius: 12, padding: space.l, gap: space.s, marginBottom: space.l },
  value: { fontFamily: fonts.figure, fontSize: 48, fontWeight: '800' },
});
