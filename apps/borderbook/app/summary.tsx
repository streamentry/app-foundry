import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { daysInYear, summarizeRules, yearBalances, yearOf, reportDate } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { shareCSV } from '../src/services/files';
import { shareYearPdf } from '../src/services/report';
import { Banner, Body, Button, Figure, IconButton, Screen } from '../src/ui/components';
import { money, plural } from '../src/ui/format';
import { serif, space, useBorderTheme } from '../src/ui/theme';

/** Pick a year, then share a PDF summary or a CSV. Nothing is sent by the app: the share sheet is the person's choice. */
export default function Summary() {
  const { records, today } = useApp();
  const { p } = useBorderTheme();
  const [year, setYear] = useState(() => yearOf(today));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const lock = useRef(false);
  const real = records.trips.filter((t) => !t.planned);
  const away = real.reduce((n, t) => n + daysInYear(t, year, today), 0);
  const asOf = reportDate(year, today);
  const rules = summarizeRules(records.rules, records.trips, asOf, records.settings.nearDays);
  const y = yearBalances(records.accounts, records.entries, records.rates, records.settings.homeCurrency, records.settings.thresholdMinor, year);

  const run = async (task: () => Promise<string | null>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const text = await task();
      if (text) setNotice({ text, tone: 'info' });
    } catch (e: unknown) {
      setNotice({ text: e instanceof Error ? e.message : 'Something went wrong.', tone: 'error' });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button icon="share" label="Make PDF" accessibilityLabel={`Make a PDF summary for ${year} and share it`} onPress={() => void run(async () => { await shareYearPdf(year); return null; })} disabled={busy} />}>
      {notice ? <Banner tone={notice.tone} text={notice.text} onDismiss={() => setNotice(null)} /> : null}
      <View style={styles.header}>
        <IconButton icon="chevronLeft" label={`Show ${year - 1}`} onPress={() => setYear(year - 1)} />
        <Text accessibilityRole="header" style={[serif, styles.year, { color: p.ink }]}>{String(year)}</Text>
        <IconButton icon="chevronRight" label={`Show ${year + 1}`} onPress={() => setYear(year + 1)} />
      </View>
      <View style={styles.figures}>
        <Figure label="Days away" value={String(away)} size={34} />
        <Figure label="Rules" value={String(rules.length)} size={34} />
        <Figure label="Accounts" value={String(y.rows.length)} size={34} />
      </View>
      <Body muted>{`${plural(real.filter((t) => daysInYear(t, year, today) > 0).length, 'trip', 'trips')} in ${year}. High-water total ${money(y.totalMinor, records.settings.homeCurrency)}${y.complete ? '' : ' (a rate is missing)'}.`}</Body>
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export trips and balances as CSV" onPress={() => void run(async () => `Exported ${plural(await shareCSV(), 'row', 'rows')}.`)} disabled={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.l },
  year: { fontSize: 24, fontWeight: '700', minWidth: 64, textAlign: 'center' },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl, marginBottom: space.l },
});
