import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { Icon } from '@foundry/icons';
import { isOut, type Reading } from '../../domain/readings.ts';
import type { RouteParam } from '../../domain/prefill.ts';
import { hasLimits, type HoldUnit } from '../../domain/units.ts';
import { t, tn } from '../../i18n';
import { useHold } from '../../state/AppState';
import { Banner, Button, EmptyState, IconButton } from '../components';
import { Screen } from '../Screen';
import { fonts, space, tabular, useHoldTheme, useShort, useSideways } from '../theme.ts';
import { ActionStage } from './ActionStage';
import { EntryStage } from './EntryStage';
import { InitialsBar } from './InitialsBar';
import { RecheckPrompt } from './RecheckPrompt';
import { useRecordForm } from './useRecordForm.ts';
import { Text } from '../Text';
import { useCount } from '../useCount.ts';

export interface RoundPosition { readonly index: number; readonly total: number }

function Progress({ index, total }: RoundPosition) {
  const { p } = useHoldTheme();
  const short = useShort();
  return (
    <View style={[styles.progress, short && styles.progressShort]} accessible accessibilityRole="progressbar" accessibilityLabel={t('round.progress', { n: index + 1, total })} accessibilityValue={{ min: 0, max: total, now: index + 1 }}>
      <View style={styles.steps}>
        {Array.from({ length: total }, (_, i) => <View key={i} style={[styles.step, { backgroundColor: i <= index ? p.accent : p.well }]} />)}
      </View>
      <Text testID="round-progress" style={[styles.count, tabular, { color: p.muted }]}>{`${index + 1}/${total}`}</Text>
    </View>
  );
}

function openHistory(unitId: string): void {
  router.dismiss();
  router.push({ pathname: '/history', params: { unitId } });
}

/** One unit in the record sheet. `onNext` moves the round on, with the saved reading or null when it was skipped. */
export function RecordUnit({ unit, round, params, onNext }: {
  unit: HoldUnit; round: RoundPosition; params: { readonly c?: RouteParam; readonly action?: RouteParam }; onNext: (saved: Reading | null) => void;
}) {
  const { p } = useHoldTheme();
  const { today, staff } = useHold();
  const form = useRecordForm(unit, params);
  const sideways = useSideways();
  const short = useShort();
  const [choosing, setChoosing] = useState(form.startsOnAction && form.out);
  const [saved, setSaved] = useState<Reading | null>(null);
  const many = round.total > 1;
  const isLast = round.index === round.total - 1;
  const header = (
    <Stack.Screen options={{
      title: unit.name,
      headerRight: saved ? undefined : () => (many
        ? <IconButton testID="skip-unit" icon="skip" label={t('round.skip')} onPress={() => onNext(null)} />
        : <IconButton testID="open-history" icon="trend" label={t('nav.history')} onPress={() => openHistory(unit.id)} />),
    }} />
  );

  if (!hasLimits(unit)) {
    return (
      <>
        {header}
        <Screen fill footer={<Button icon="edit" label={t('record.setLimits')} onPress={() => router.replace({ pathname: '/unit-form', params: { id: unit.id } })} />}>
          <EmptyState look={{ ink: p.muted, soft: p.well, icon: 'thermometer' }} title={t('board.status.noLimits')} body={t('err.setLimitsFirst', { name: unit.name })} />
        </Screen>
      </>
    );
  }
  if (saved) {
    return <>{header}<RecheckPrompt reading={saved} unitName={unit.name} scale={form.scale} nextLabel={t(many && !isLast ? 'round.next' : 'common.done')} onDone={() => onNext(saved)} /></>;
  }
  const commit = async () => {
    const reading = await form.save();
    if (reading) { if (isOut(reading.status)) setSaved(reading); else onNext(reading); }
  };
  const actionStage = choosing && form.out;
  const progress = many ? <Progress {...round} /> : null;
  const primary = form.out && !actionStage
    ? <Button testID="choose-action" icon="wrench" label={t('record.chooseAction')} onPress={() => setChoosing(true)} />
    : <Button testID="save-reading" icon="save" label={t('record.save')} disabled={form.tenths === null || form.saving || (form.out && form.actionId === null)}
        hint={form.out && form.actionId === null ? t('record.chooseAction') : undefined} onPress={() => void commit()} />;
  return (
    <>
      {header}
      <Screen key={actionStage ? 'action' : 'entry'} fill={!actionStage} footer={(
        <View style={[styles.footer, short && styles.footerShort]}>
          {form.error ? <Banner tone="error" text={form.error} onDismiss={() => form.setError(null)} /> : null}
          <View style={sideways ? styles.sign : [styles.footer, short && styles.footerShort]}>
            <View style={sideways && styles.half}><InitialsBar field={form.initials} staff={staff} /></View>
            <View style={sideways && styles.half}>{primary}</View>
          </View>
        </View>
      )}>
        {actionStage ? <>{progress}<ActionStage unit={unit} form={form} onEdit={() => setChoosing(false)} /></> : <EntryStage unit={unit} form={form} today={today} progress={progress} />}
      </Screen>
    </>
  );
}

/** Shown once every unit in a round has been read or skipped. */
export function RoundDone({ readings }: { readings: readonly Reading[] }) {
  const { p } = useHoldTheme();
  const count = useCount();
  const recorded = readings.length > 0;
  // A round in which every unit was skipped is not counted as done.
  useEffect(() => { if (recorded) count('round_done'); }, [recorded, count]);
  const out = readings.filter((r) => isOut(r.status)).length;
  return (
    <>
      <Stack.Screen options={{ title: '', headerRight: undefined }} />
      <Screen fill footer={<Button testID="round-done" label={t('common.done')} onPress={() => router.back()} />}>
        <View style={styles.middle}>
          <EmptyState look={{ ink: p.ok, soft: p.okSoft, icon: 'done' }} title={t('round.done')} body={[tn('count.reading', readings.length), ...(out ? [tn('count.out', out)] : [])].join(' · ')} />
          {out ? <View style={styles.warn}><Icon name="warning" size={18} color={p.out} /><Text style={[styles.warnText, { color: p.out }]}>{t('round.recheck')}</Text></View> : null}
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  footer: { gap: space.m },
  footerShort: { gap: space.s },
  sign: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xl },
  half: { flex: 1 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  progressShort: { marginBottom: space.xs },
  steps: { flex: 1, flexDirection: 'row', gap: 4 },
  step: { flex: 1, height: 5, borderRadius: 3 },
  count: { fontFamily: fonts.body, fontSize: 14, fontWeight: '600' },
  middle: { flexGrow: 1, justifyContent: 'center' },
  warn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.s },
  warnText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', flexShrink: 1 },
});
