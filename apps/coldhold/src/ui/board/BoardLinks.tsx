import { Pressable, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { t } from '../../i18n';
import { fonts, radius, space, tabular, tileLabel, useHoldTheme, useStacked } from '../theme.ts';
import { Text } from '../Text';

function Tile({ icon, label, detail, href, testID }: { icon: IconName; label: string; detail?: string; href: Href; testID: string }) {
  const { p } = useHoldTheme();
  const stacked = useStacked();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.tile, stacked && styles.tileStacked, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <Icon name={icon} size={24} color={p.accent} weight="medium" />
      <Text style={[styles.label, stacked && styles.labelStacked, { color: p.ink }]} {...(stacked ? null : tileLabel(label))}>{label}</Text>
      {detail ? <Text style={[styles.detail, !stacked && styles.corner, tabular, { color: p.muted }]}>{detail}</Text> : null}
    </Pressable>
  );
}

/** The three places a shift needs besides the board. */
export function BoardLinks({ done, total, units }: { done: number; total: number; units: number }) {
  const stacked = useStacked();
  return (
    <View style={[styles.row, stacked && styles.rowStacked]}>
      <Tile testID="open-checklist" icon={total > 0 && done === total ? 'done' : 'list'} label={t('tile.checklist')} detail={total ? `${done}/${total}` : undefined} href="/checklist" />
      <Tile testID="open-log" icon="document" label={t('nav.log')} href="/log" />
      <Tile testID="open-units" icon="fridge" label={t('nav.units')} detail={units ? String(units) : undefined} href="/units" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s },
  rowStacked: { flexDirection: 'column' },
  tile: { flex: 1, minHeight: 84, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.card, justifyContent: 'center', padding: space.m, gap: space.xs },
  tileStacked: { flex: 0, minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.m },
  labelStacked: { flex: 1 },
  label: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  corner: { position: 'absolute', top: space.m, end: space.m },
  detail: { fontFamily: fonts.body, fontSize: 14, fontWeight: '600' },
});
