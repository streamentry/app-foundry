import { useState } from 'react';
import { View } from 'react-native';
import { addDays } from '../domain/dates.ts';
import { plural } from '../domain/text.ts';
import { shareReadingsCSV, shareTextSummary } from '../services/files.ts';
import { useHold } from '../state/AppState';
import { Banner, Button, Heading } from './components';
import { DateField } from './forms';
import { space } from './theme.ts';
import { useRunner } from './useRunner.ts';

/** Log heading plus the date-range export controls. Exports happen only when the person taps a button. */
export function LogToolbar({ error }: { error: string | null }) {
  const { scale, today } = useHold();
  const [from, setFrom] = useState(() => addDays(today, -6));
  const [to, setTo] = useState(today);
  const { busy, message, setMessage, run } = useRunner();
  const rangeOk = from <= to;
  return (
    <View>
      <Heading title="Log" note="Every reading with its action and recheck, newest day first. Readings cannot be edited or deleted one by one." />
      {error ? <Banner tone="error" text={error} /> : null}
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DateField label="From" value={from} onChange={setFrom} maximumDate={new Date()} />
      <DateField label="To" value={to} onChange={setTo} maximumDate={new Date()} />
      {!rangeOk ? <Banner tone="error" text="The From date must be on or before the To date." /> : null}
      <Button label="Export CSV" hint="Saves readings for these dates as a CSV file" disabled={busy || !rangeOk}
        onPress={() => void run(async () => `Exported ${plural(await shareReadingsCSV({ from, to }), 'reading')}.`)} />
      <Button kind="quiet" label="Share summary" hint="Shares a text summary" disabled={busy || !rangeOk}
        onPress={() => void run(async () => `Summary covers ${plural(await shareTextSummary(from, to, scale), 'reading')}.`)} />
      <View style={{ height: space.l }} />
    </View>
  );
}
