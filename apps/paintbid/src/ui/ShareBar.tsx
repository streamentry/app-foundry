import { StyleSheet, View } from 'react-native';
import type { RoomShares } from '../domain/index.ts';
import { useBidTheme } from './theme';

/** A thin bar showing walls, ceiling and trim-and-other as shares of a room's price. */
export function ShareBar({ shares }: { shares: RoomShares }) {
  const { p } = useBidTheme();
  const pct = (bps: number) => Math.round(bps / 100);
  const label = `Price share: walls ${pct(shares.wallsBps)} percent, ceiling ${pct(shares.ceilingBps)} percent, trim and other ${pct(shares.otherBps)} percent`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.track, { backgroundColor: p.well }]}>
      <View style={{ flex: shares.wallsBps, backgroundColor: p.accent }} />
      <View style={{ flex: shares.ceilingBps, backgroundColor: p.ink }} />
      <View style={{ flex: shares.otherBps, backgroundColor: p.muted }} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { height: 6, borderRadius: 3, overflow: 'hidden', flexDirection: 'row', marginTop: 10 } });
