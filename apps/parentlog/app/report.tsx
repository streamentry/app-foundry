import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addDays, entriesInRange, entryDay, type DateKey } from '../src/domain/index.ts';
import { shareCSV } from '../src/services/files';
import { shareReportPdf } from '../src/services/report';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Figure, Screen } from '../src/ui/components';
import { Chip, DateField } from '../src/ui/fields';
import { plural } from '../src/ui/format';
import { useLogTheme, space } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

type Preset = 'month' | '30' | '90' | 'all' | 'custom';
const PRESETS: readonly { readonly key: Preset; readonly label: string }[] = [
  { key: 'month', label: 'This month' }, { key: '30', label: '30 days' }, { key: '90', label: '3 months' }, { key: 'all', label: 'All time' }, { key: 'custom', label: 'Custom' },
];

function rangeFor(preset: Preset, today: DateKey, first: DateKey, custom: { from: DateKey; to: DateKey }): { from: DateKey; to: DateKey } {
  switch (preset) {
    case 'month': return { from: `${today.slice(0, 8)}01`, to: today };
    case '30': return { from: addDays(today, -29), to: today };
    case '90': return { from: addDays(today, -89), to: today };
    case 'all': return { from: first, to: today };
    case 'custom': return custom;
  }
}

/** Choose a date range, then share a dated PDF. Nothing is marked as sent: the share sheet is the user's own. */
export default function Report() {
  const { p } = useLogTheme();
  const { records, today } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState({ from: addDays(today, -29), to: today });
  const first = useMemo(() => records.entries.reduce<DateKey>((min, e) => { const k = entryDay(e); return k < min ? k : min; }, today), [records.entries, today]);
  const { from, to } = rangeFor(preset, today, first, custom);
  const count = entriesInRange(records.entries, from, to).length;
  const invalid = from > to;

  return (
    <Screen footer={<Button icon="share" label="Share PDF" accessibilityLabel="Share the report as a PDF" disabled={busy || invalid || count === 0} onPress={() => void run(async () => { await shareReportPdf(records.entries, records.settings, from, to); return null; })} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <View accessibilityRole="radiogroup" accessibilityLabel="Range" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l }}>
        {PRESETS.map((o) => <Chip key={o.key} icon="calendar" label={o.label} on={o.key === preset} onPress={() => setPreset(o.key)} />)}
      </View>
      {preset === 'custom' ? (
        <>
          <DateField label="From" value={custom.from} onChange={(v) => v && setCustom((c) => ({ ...c, from: v }))} maximumDate={new Date()} />
          <DateField label="To" value={custom.to} onChange={(v) => v && setCustom((c) => ({ ...c, to: v }))} maximumDate={new Date()} />
        </>
      ) : null}
      <Figure label="In this range" value={plural(count, 'entry', 'entries')} size={28} color={p.ink} />
      {invalid ? <Banner tone="error" text="The start date is after the end date." /> : null}
      <Body muted>{`${from} to ${to}. Edits and withdrawn entries are listed.`}</Body>
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export every entry as CSV" disabled={busy} onPress={() => void run(async () => `Exported ${plural(await shareCSV(), 'entry', 'entries')}.`)} />
    </Screen>
  );
}
