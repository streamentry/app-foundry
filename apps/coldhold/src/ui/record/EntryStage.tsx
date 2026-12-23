import { StyleSheet, View } from 'react-native';
import { bandScale } from '../../domain/board.ts';
import type { DateKey } from '../../domain/dates.ts';
import { isOut, READING_STATUS_KEYS } from '../../domain/readings.ts';
import type { HoldUnit } from '../../domain/units.ts';
import { t } from '../../i18n';
import { BandBar } from '../BandBar';
import { Banner, StatusChip } from '../components';
import { limitsText } from '../describe.ts';
import { moment } from '../format.ts';
import { showEntry, showTemp } from '../numbers.ts';
import { fonts, space, tabular, useCompact, useHoldTheme } from '../theme.ts';
import { EraseKey, Keypad } from './Keypad';
import type { RecordForm } from './useRecordForm.ts';
import { Text } from '../Text';

function Readout({ form }: { form: RecordForm }) {
  const { p } = useHoldTheme();
  const compact = useCompact();
  const { text, scale, setText, out } = form;
  const blank = text === '';
  const size = compact ? 52 : 68;
  return (
    <View style={styles.readout}>
      <View style={styles.erase} />
      <Text
        testID="readout"
        accessibilityLiveRegion="polite"
        accessibilityLabel={blank ? t('keypad.none') : `${showEntry(text)} °${scale}`}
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

/** First stage of the sheet: the number, where it falls against the limits as it is typed, and the keypad. */
export function EntryStage({ unit, form, today }: { unit: HoldUnit; form: RecordForm; today: DateKey }) {
  const { p } = useHoldTheme();
  const { last, scale, status, tenths, text } = form;
  const band = bandScale(unit);
  const recheck = last !== null && isOut(last.status);
  const context = [
    ...(status ? [limitsText(unit, scale)] : []),
    ...(last && !recheck ? [t('record.last', { temp: showTemp(last.tenths, scale), time: moment(last.takenAt, today) })] : []),
    ...(last ? [] : [t('row.none')]),
  ];
  const typing = text !== '' && text !== '-' && tenths === null;
  return (
    <View style={styles.fill}>
      {last && recheck ? (
        <Banner tone="due" text={t('record.recheckOf', { temp: showTemp(last.tenths, scale), time: moment(last.takenAt, today), initials: last.initials })} />
      ) : null}
      <View style={styles.stage}>
        <Readout form={form} />
        <View style={styles.chip}>
          {status ? <StatusChip large status={isOut(status) ? 'out' : 'ok'} word={t(READING_STATUS_KEYS[status])} />
            : <Text style={[styles.hint, { color: p.muted }]}>{typing ? t('err.tempRange') : t('record.limits', { limits: limitsText(unit, scale) })}</Text>}
        </View>
        {band ? <BandBar scale={band} tenths={tenths} status={status && isOut(status) ? 'out' : 'ok'} /> : null}
        <Text style={[styles.hint, tabular, { color: p.muted }]}>{context.join(' · ')}</Text>
      </View>
      <Keypad text={text} onChange={form.setText} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  stage: { flexGrow: 1, justifyContent: 'center', gap: space.m, paddingBottom: space.l },
  readout: { flexDirection: 'row', alignItems: 'center' },
  erase: { width: 56 },
  value: { flex: 1, textAlign: 'center', fontFamily: fonts.figure, fontWeight: '700' },
  degree: { fontFamily: fonts.figure, fontWeight: '600' },
  chip: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  hint: { flexShrink: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
