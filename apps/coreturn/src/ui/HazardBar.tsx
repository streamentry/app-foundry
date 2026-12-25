import { useState } from 'react';
import { View } from 'react-native';
import { usePaint } from './style.ts';
import { STRIPE, stripeCount } from './stripes.ts';

const HEIGHT = 18;

/** All the money that is out. The part of it that is at risk wears the stripes of a workshop floor. */
export function HazardBar({ risk, out, spoken }: { risk: number; out: number; spoken: string }) {
  const paint = usePaint();
  const [width, setWidth] = useState(0);
  const striped = out > 0 ? (width * risk) / out : 0;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={spoken}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        height: HEIGHT,
        flexDirection: 'row',
        backgroundColor: paint.slabdim,
        overflow: 'hidden',
      }}
    >
      <View style={{ width: striped, backgroundColor: paint.hazard, overflow: 'hidden' }}>
        {Array.from({ length: stripeCount(striped) }, (_, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              top: -HEIGHT / 2,
              start: i * STRIPE - STRIPE,
              width: STRIPE / 2,
              height: HEIGHT * 2,
              backgroundColor: paint.onfill,
              transform: [{ rotate: '35deg' }],
            }}
          />
        ))}
      </View>
    </View>
  );
}
