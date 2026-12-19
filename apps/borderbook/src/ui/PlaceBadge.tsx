import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CELL, PatternMarks } from './BandCell';
import { patternFor } from './YearBand';
import { useBorderTheme } from './theme';

/** A place's year-band cell at list size: same pattern and code, so a trip row matches the band above it. Decorative; the row's label names the place. */
export const PlaceBadge = memo(function PlaceBadge({ code, order, planned }: { code: string; order: readonly string[]; planned: boolean }) {
  const { p } = useBorderTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, { backgroundColor: p.panel, borderColor: planned ? p.planned : p.rule, borderStyle: planned ? 'dashed' : 'solid' }]}
    >
      {planned ? null : <PatternMarks kind={patternFor(code, order)} p={p} />}
      <Text maxFontSizeMultiplier={1.4} style={[styles.code, { color: p.ink }]}>{code}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  badge: { width: CELL, height: CELL, borderRadius: 4, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 10, fontWeight: '800' },
});
