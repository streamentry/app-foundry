import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { ROW_MIN, space, useBinderTheme } from '../theme';

/** A tappable page row: a tinted disc with a symbol, up to two lines of text and a trailing element. At least 64pt tall. */
export function ListRow({ icon, tint, title, subtitle, trailing, onPress, label }: {
  icon: IconName; tint: string; title: string; subtitle?: string; trailing?: ReactNode; onPress: () => void; label: string;
}) {
  const { p } = useBinderTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <View style={[styles.disc, { backgroundColor: tint }]}>
        <Icon name={icon} size={22} color={p.ink} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: p.ink }]} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[styles.sub, { color: p.muted }]} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: ROW_MIN, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  disc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 14, lineHeight: 19, marginTop: 1 },
});
