import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { bandScale } from '../../domain/board.ts';
import type { DateKey } from '../../domain/dates.ts';
import { isOut, READING_STATUS_KEYS } from '../../domain/readings.ts';
import type { HoldUnit } from '../../domain/units.ts';
import { t } from '../../i18n';
import { BandBar } from '../BandBar';
import { Banner, StatusChip } from '../components';
import { limitsText, spokenLimits } from '../describe.ts';
import { isTiny, readoutSize } from '../layout.ts';
import { moment } from '../format.ts';
import { sayEntry, sayTemp, showEntry, showTemp } from '../numbers.ts';
import { fonts, space, tabular, useHoldTheme, useShort, useSideways, useStacked, useUsableHeight } from '../theme.ts';
import { useAnnounce } from '../useAnnounce.ts';
import { EraseKey, Keypad, KEYPAD_MAX } from './Keypad';
import type { RecordForm } from './useRecordForm.ts';
import { Text } from '../Text';

function Readout({ form }: { form: RecordForm }) {
  const { p } = useHoldTheme();
  const { text, scale, setText, out, status } = form;
  const blank = text === '';
  const size = readoutSize(useUsableHeight(), useStacked());
  const spoken = [sayEntry(text, scale), ...(status ? [t(READING_STATUS_KEYS[status])] : [])].join(t('list.sep'));
  useAnnounce(spoken);
  return (
    <View style={styles.readout}>
      <View style={styles.erase} />
      <Text
        testID="readout"
        accessibilityLiveRegion="polite"
        accessibilityLabel={spoken}
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.value, tabular, { fontSize: size, lineHeight: size * 1.15, color: blank ? p.muted : out ? p.out : p.ink }]}
      >
        {blank ? '–' : showEntry(text)}
        <Text style={[styles.degree, { color: p.muted, fontSize: size * 0.42 }]}>{` °${scale}`}</Text>
      </Text>
      <EraseKey text={text} onChange={setText} />
    </View>
  );
}

/**
 * First stage of the sheet: `progress` of the round, the number, where it falls against the limits as it is typed, and the
 * keypad. On a phone turned sideways the keypad stands beside the rest, so the number stays in view while typing.
 */
export function EntryStage({ unit, form, today, progress }: { unit: HoldUnit; form: RecordForm; today: DateKey; progress: ReactNode }) {
  const { p } = useHoldTheme();
  const sideways = useSideways();
  const short = useShort();
  const tiny = isTiny(useUsableHeight()) && !sideways;
  const { last, scale, status, tenths, text } = form;
  const band = bandScale(unit);
  const recheck = last !== null && isOut(last.status);
  const limits = limitsText(unit, scale);
  const said = spokenLimits(unit, scale);
  const recheckOf = (temp: typeof showTemp) => (last && recheck ? t('record.recheckOf', { temp: temp(last.tenths, scale), time: moment(last.takenAt, today), initials: last.initials }) : null);
  const recheckNote = recheckOf(showTemp);
  const context = (temp: typeof showTemp, range: string) => [
    ...(status && !short ? [range] : []),
    ...(last && !recheck ? [t('record.last', { temp: temp(last.tenths, scale), time: moment(last.takenAt, today) })] : []),
    ...(last ? [] : [t('row.none')]),
  ];
  const typing = text !== '' && text !== '-' && tenths === null;
  return (
    <View style={sideways ? styles.sides : styles.fill}>
      <View style={sideways ? styles.side : styles.fill}>
        {progress}
        {recheckNote && !short ? <Banner tone="due" text={recheckNote} spoken={recheckOf(sayTemp) ?? undefined} /> : null}
        <View style={[styles.stage, short && styles.stageShort]}>
          <Readout form={form} />
          <View style={[styles.chip, short && styles.chipShort]}>
            {status ? <StatusChip large={!short} status={isOut(status) ? 'out' : 'ok'} word={t(READING_STATUS_KEYS[status])} /> : null}
            {status && short ? <Text accessibilityLabel={said} style={[styles.hint, tabular, { color: p.muted }]}>{limits}</Text> : null}
            {status ? null
              : <Text accessibilityLabel={typing ? undefined : t('record.limits', { limits: said })} style={[styles.hint, { color: p.muted }]}>{typing ? t('err.tempRange') : t('record.limits', { limits })}</Text>}
          </View>
          {/* Its message is in the words around it, so on the smallest phones it makes room for the recheck note. */}
          {band && !(tiny && recheckNote) ? <BandBar scale={band} tenths={tenths} status={status && isOut(status) ? 'out' : 'ok'} /> : null}
          {recheckNote && short ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={recheckOf(sayTemp) ?? undefined} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={[styles.hint, tabular, { color: p.due }]}>{recheckNote}</Text>
            : <Text accessibilityLabel={context(sayTemp, said).join(t('list.sep'))} style={[styles.hint, tabular, { color: p.muted }]}>{context(showTemp, limits).join(' · ')}</Text>}
        </View>
      </View>
      <View style={sideways ? styles.side : styles.keys}><Keypad text={text} onChange={form.setText} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  sides: { flexGrow: 1, flexDirection: 'row', gap: space.xl },
  side: { flex: 1 },
  /** Free height goes to the keys first; once they are full size the reading above gets the rest. */
  keys: { flexGrow: 100, maxHeight: KEYPAD_MAX },
  stage: { flexGrow: 1, justifyContent: 'center', gap: space.m, paddingBottom: space.l },
  stageShort: { gap: space.xs, paddingBottom: space.s },
  readout: { flexDirection: 'row', alignItems: 'center' },
  erase: { width: 56 },
  value: { flex: 1, textAlign: 'center', fontFamily: fonts.figure, fontWeight: '700' },
  degree: { fontFamily: fonts.figure, fontWeight: '600' },
  chip: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  chipShort: { minHeight: 28, gap: space.s },
  hint: { flexShrink: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
