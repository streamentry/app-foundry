import { StyleSheet, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { isOut, READING_STATUS_KEYS, type Reading } from '../../domain/readings.ts';
import type { TempScale } from '../../domain/temperature.ts';
import { t } from '../../i18n';
import { StatusChip } from '../components';
import { clock } from '../format.ts';
import { sayTemp, showTemp } from '../numbers.ts';
import { fonts, space, tabular, useHoldTheme } from '../theme.ts';
import { Text } from '../Text';

export interface ReadingRowProps {
  readonly reading: Reading;
  /** Unit name, or a date on a single unit's history. */
  readonly title: string;
  readonly scale: TempScale;
  /** The later reading that rechecked this one, if any. */
  readonly recheck: Reading | undefined;
}

function spokenRow({ reading: r, title, scale, recheck }: ReadingRowProps): string {
  const out = isOut(r.status);
  return [
    title, clock(r.takenAt), sayTemp(r.tenths, scale), t(READING_STATUS_KEYS[r.status]), r.initials,
    ...(out ? [r.action] : []),
    ...(r.note ? [r.note] : []),
    ...(out ? [recheck ? t('log.rechecked', { time: clock(recheck.takenAt), temp: sayTemp(recheck.tenths, scale) }) : t('log.noRecheck')] : []),
  ].join(t('list.sep'));
}

/** One reading. In range it is a single line; out of range it opens up to show the action, the note and the recheck. */
export function ReadingRow(props: ReadingRowProps) {
  const { reading: r, title, scale, recheck } = props;
  const { p } = useHoldTheme();
  const out = isOut(r.status);
  return (
    <View testID={out ? 'reading-out' : 'reading-ok'} accessible accessibilityLabel={spokenRow(props)} style={styles.row}>
      <Icon name={out ? 'warning' : 'check'} size={18} color={out ? p.out : p.ok} weight="bold" style={styles.mark} />
      <View style={styles.main}>
        <View style={styles.head}>
          <View style={styles.names}>
            <Text style={[styles.title, { color: p.ink }]} numberOfLines={2}>{title}</Text>
            <Text style={[styles.meta, tabular, { color: p.muted }]}>{`${clock(r.takenAt)} · ${r.initials}`}</Text>
          </View>
          <Text style={[styles.temp, tabular, { color: out ? p.out : p.ink }]}>{showTemp(r.tenths, scale)}</Text>
        </View>
        {out ? <StatusChip status="out" word={t(READING_STATUS_KEYS[r.status])} /> : null}
        {out ? <Detail icon="wrench" text={r.action} color={p.ink} /> : null}
        {r.note ? <Detail icon="note" text={r.note} color={p.ink} /> : null}
        {out ? <Detail icon={recheck ? 'done' : 'timer'} color={recheck ? p.ok : p.due}
          text={recheck ? t('log.rechecked', { time: clock(recheck.takenAt), temp: showTemp(recheck.tenths, scale) }) : t('log.noRecheck')} /> : null}
      </View>
    </View>
  );
}

function Detail({ icon, text, color }: { icon: 'wrench' | 'note' | 'done' | 'timer'; text: string; color: string }) {
  return (
    <View style={styles.detail}>
      <Icon name={icon} size={16} color={color} style={styles.detailIcon} />
      <Text style={[styles.detailText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.m, paddingVertical: space.s + 2, paddingHorizontal: space.l },
  mark: { marginTop: 3 },
  main: { flex: 1, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  names: { flex: 1 },
  title: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  temp: { fontFamily: fonts.figure, fontSize: 21, fontWeight: '700' },
  detail: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s },
  detailIcon: { marginTop: 2 },
  detailText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
});
