import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { RADIUS, SERIF, space, useBinderTheme } from './theme';

/** The top of a detail screen: a tinted symbol disc, a serif title and one supporting line. A non-text anchor above the fold. */
export function DetailHeader({ icon, tint, title, subtitle, children }: {
  icon: IconName; tint: string; title: string; subtitle: string; children?: ReactNode;
}) {
  const { p } = useBinderTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: tint, borderColor: p.rule }]}>
      <View style={styles.row}>
        <View style={[styles.disc, { backgroundColor: p.panel }]}>
          <Icon name={icon} size={30} color={p.ink} />
        </View>
        <View style={styles.text}>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
          <Text style={[styles.sub, { color: p.muted }]}>{subtitle}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, gap: space.m, marginBottom: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  disc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontSize: 26, lineHeight: 31, fontFamily: SERIF, fontWeight: '700' },
  sub: { fontSize: 15, lineHeight: 21, marginTop: 2 },
});
