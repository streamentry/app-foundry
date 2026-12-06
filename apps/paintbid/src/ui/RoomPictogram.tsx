import { StyleSheet, View } from 'react-native';
import { useBidTheme } from './theme';

/** A drawn room: back wall, side walls and ceiling shaded when those surfaces are painted. Decorative only. */
export function RoomPictogram({ walls, ceiling, size = 56 }: { walls: boolean; ceiling: boolean; size?: number }) {
  const { p } = useBidTheme();
  const band = Math.round(size * 0.22);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.box, { width: size, height: size, backgroundColor: p.well, borderColor: p.rule }]}>
      <View style={[styles.ceiling, { height: band, backgroundColor: ceiling ? p.accent : p.rule, opacity: ceiling ? 0.85 : 0.5 }]} />
      <View style={styles.middle}>
        <View style={[styles.side, { width: band, backgroundColor: walls ? p.accent : p.rule, opacity: walls ? 0.55 : 0.5 }]} />
        <View style={[styles.back, { backgroundColor: p.panel, borderColor: p.rule }]} />
        <View style={[styles.side, { width: band, backgroundColor: walls ? p.accent : p.rule, opacity: walls ? 0.55 : 0.5 }]} />
      </View>
      <View style={[styles.floor, { backgroundColor: p.muted }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  ceiling: { width: '100%' },
  middle: { flex: 1, flexDirection: 'row' },
  side: { height: '100%' },
  back: { flex: 1, borderWidth: 1 },
  floor: { height: 3, width: '100%', opacity: 0.6 },
});
