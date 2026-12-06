import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useBorderTheme } from './theme';

const DASHES = 36;

/** The stamp-like perforated edge along the top of a gauge card, drawn with alternating dashes. */
export const Perforation = memo(function Perforation() {
  const { p } = useBorderTheme();
  return (
    <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: DASHES }, (_, i) => <View key={i} style={[styles.dash, { backgroundColor: i % 2 === 0 ? p.rule : 'transparent' }]} />)}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', height: 3, marginBottom: 10 },
  dash: { flex: 1, height: 3 },
});
