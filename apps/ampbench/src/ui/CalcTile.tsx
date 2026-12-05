import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, MIN_TARGET, space, useBenchTheme } from './theme';

/** Home tile: the calculator's name, the formula it works from, and a one-line description. */
export function CalcTile({ title, formula, detail, onPress }: { title: string; formula: string; detail: string; onPress: () => void }) {
  const { p } = useBenchTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.8 : 1 }]}
    >
      <View style={[styles.well, { backgroundColor: p.well }]}>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={[styles.formula, { color: p.accent }]}>{formula}</Text>
      </View>
      <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
      <Text style={[styles.detail, { color: p.muted }]}>{detail}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { minHeight: MIN_TARGET * 2, borderWidth: 1, borderRadius: 8, padding: space.l, marginBottom: space.m },
  well: { borderRadius: 6, paddingVertical: space.s, paddingHorizontal: space.m, marginBottom: space.m, alignSelf: 'flex-start' },
  formula: { fontFamily: fonts.mono, fontSize: 18, fontWeight: '700' },
  title: { fontFamily: fonts.body, fontSize: 20, fontWeight: '800' },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, marginTop: space.xs },
});
