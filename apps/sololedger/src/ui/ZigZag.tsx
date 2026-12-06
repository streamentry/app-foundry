import { StyleSheet, View } from 'react-native';

const TOOTH = 6;
const COUNT = 90;

/**
 * A torn paper edge: a row of small triangles in the colour of the paper behind. It is decorative and hidden from
 * screen readers. The triangles are Views with border widths, so no image or SVG library is needed.
 */
export function ZigZag({ color }: { color: string }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.strip}>
      {Array.from({ length: COUNT }, (_, i) => <View key={i} style={[styles.tooth, { borderBottomColor: color }]} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', height: TOOTH, overflow: 'hidden', width: '100%' },
  tooth: {
    width: 0, height: 0, borderStyle: 'solid', borderLeftWidth: TOOTH, borderRightWidth: TOOTH, borderBottomWidth: TOOTH,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
  },
});
