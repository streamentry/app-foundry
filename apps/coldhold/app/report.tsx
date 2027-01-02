import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays, dayEndMs, dayStartMs, type DateKey } from '../src/domain/dates.ts';
import { readingsBetween } from '../src/data/repository.ts';
import { isOut } from '../src/domain/readings.ts';
import { t, tn } from '../src/i18n';
import { shareReadingsCSV, shareReport, shareTextSummary } from '../src/services/files.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Button, SectionLabel } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/forms';
import { Group, GroupBody, Row } from '../src/ui/rows';
import { Screen } from '../src/ui/Screen';
import { space } from '../src/ui/theme.ts';
import { useCount } from '../src/ui/useCount.ts';
import { useRunner } from '../src/ui/useRunner.ts';

type Preset = '1' | '7' | '30' | 'custom';
interface Counts { readonly readings: number; readonly out: number }

function useCounts(from: DateKey, to: DateKey): Counts | null {
  const [counts, setCounts] = useState<Counts | null>(null);
  useEffect(() => {
    let active = true;
    readingsBetween(dayStartMs(from), dayEndMs(to))
      .then((rows) => { if (active) setCounts({ readings: rows.length, out: rows.filter((r) => isOut(r.status)).length }); })
      .catch(() => { if (active) setCounts(null); });
    return () => { active = false; };
  }, [from, to]);
  return counts;
}

/** Pick a range, then a format. Files are made and shared only when a button is tapped. */
export default function Report() {
  const { scale, today, kitchen, setKitchen } = useHold();
  const [preset, setPreset] = useState<Preset>('7');
  const [custom, setCustom] = useState({ from: addDays(today, -6), to: today });
  const [name, setName] = useState(kitchen);
  const { busy, message, setMessage, run } = useRunner();
  const count = useCount();
  const range = preset === 'custom' ? custom : { from: addDays(today, 1 - Number(preset)), to: today };
  const valid = range.from <= range.to;
  const counts = useCounts(range.from, range.to);
  const make = (task: () => Promise<void>) => () => void run(async () => {
    if (name.trim() !== kitchen) await setKitchen(name);
    await task();
    count('log_shared');
    return null;
  });
  const now = new Date();
  return (
    <Screen testID="report" footer={<Button testID="share-pdf" icon="share" label={t('report.pdf')} disabled={busy || !valid} onPress={make(() => shareReport({ ...range, scale, kitchen: name.trim() }))} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Choice<Preset> testID="range" label={t('report.range')} value={preset} onChange={setPreset}
        options={[{ value: '1', label: t('day.today') }, { value: '7', label: t('span.week') }, { value: '30', label: t('span.month') }, { value: 'custom', label: t('report.custom'), icon: 'calendar' }]} />
      {preset === 'custom' ? (
        <Group>
          <GroupBody><DateField testID="from" label={t('report.from')} value={custom.from} maximumDate={now} onChange={(from) => setCustom((c) => ({ ...c, from }))} /></GroupBody>
          <GroupBody><DateField testID="to" label={t('report.to')} value={custom.to} maximumDate={now} onChange={(to) => setCustom((c) => ({ ...c, to }))} /></GroupBody>
        </Group>
      ) : null}
      {!valid ? <Banner tone="error" text={t('report.rangeError')} /> : null}
      {valid && counts ? <Banner text={[tn('count.reading', counts.readings), ...(counts.out ? [tn('count.out', counts.out)] : [])].join(' · ')} /> : null}
      <Field testID="kitchen" label={t('field.kitchen')} value={name} onChangeText={setName} placeholder={t('field.kitchenHint')} maxLength={60} autoCorrect={false} returnKeyType="done" />
      <View style={styles.other}>
        <SectionLabel>{t('report.other')}</SectionLabel>
        <Group caption={t('records.note')}>
          <Row testID="share-csv" icon="exportTable" label={t('report.csv')} chevron={false} disabled={busy || !valid} onPress={make(async () => { await shareReadingsCSV(range); })} />
          <Row testID="share-text" icon="message" label={t('report.text')} chevron={false} disabled={busy || !valid} onPress={make(async () => { await shareTextSummary(range.from, range.to, scale); })} />
        </Group>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ other: { marginTop: -space.m } });
