import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { recheckDueAt, RECHECK_MINUTES, type Reading } from '../../domain/readings.ts';
import type { TempScale } from '../../domain/temperature.ts';
import { t } from '../../i18n';
import { scheduleRecheck, type RecheckResult } from '../../services/reminders.ts';
import { Banner, Button, EmptyState } from '../components';
import { clock } from '../format.ts';
import { showTemp } from '../numbers.ts';
import { Screen } from '../Screen';
import { statusLook, useHoldTheme } from '../theme.ts';

/** After an out-of-range reading is saved: offer a reminder, and say the unit stays out of range until rechecked. */
export function RecheckPrompt({ reading, unitName, scale, nextLabel, onDone }: {
  reading: Reading; unitName: string; scale: TempScale; nextLabel: string; onDone: () => void;
}) {
  const { p } = useHoldTheme();
  const [result, setResult] = useState<RecheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [openedAt] = useState(() => Date.now());
  const remind = async () => {
    setBusy(true);
    setResult(await scheduleRecheck(reading, unitName));
    setBusy(false);
  };
  const set = result === 'scheduled';
  return (
    <Screen fill footer={(
      <>
        {set ? null : <Button testID="remind-recheck" icon="bell" label={t('recheck.button', { minutes: RECHECK_MINUTES })} disabled={busy} onPress={() => void remind()} />}
        <Button testID="recheck-done" kind={set ? 'primary' : 'quiet'} label={nextLabel} onPress={onDone} />
      </>
    )}>
      <View style={styles.middle}>
        <EmptyState look={{ ...statusLook(p, 'out'), icon: 'timer' }} title={t('recheck.title')} body={t('recheck.body', { unit: unitName, temp: showTemp(reading.tenths, scale), action: reading.action })} />
        {set ? <Banner text={t('recheck.set', { time: clock(Math.max(openedAt, recheckDueAt(reading))) })} /> : null}
        {result === 'denied' || result === 'failed' ? <Banner tone="error" text={t(result === 'denied' ? 'reminders.denied' : 'recheck.failed')} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ middle: { flexGrow: 1, justifyContent: 'center' } });
