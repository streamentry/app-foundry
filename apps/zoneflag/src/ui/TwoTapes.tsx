import { useState } from 'react';
import { View } from 'react-native';
import { crossing, type Dot } from '../yard/crossing.ts';
import { sayLength, type System } from '../yard/tape.ts';
import type { Part, Tape } from '../yard/types.ts';
import { PartPlate } from './Flag.tsx';
import { useLook } from './look.ts';
import { Type } from './Type.tsx';

const LABEL = 128;

/** Two fixed points, an arc around each, and the part where the arcs cross. */
export function TwoTapes({
  part,
  first,
  second,
  system,
}: {
  part: Part;
  first: Tape;
  second: Tape;
  system: System;
}) {
  const look = useLook();
  const [side, setSide] = useState(0);
  const drawn = crossing(first.length, second.length, part.between);
  if (!drawn.meets) {
    return (
      <Type hue="alarm" style={{ padding: 14 }}>
        {drawn.gap === 'short'
          ? 'These two tapes do not reach each other. Measure once more.'
          : 'One tape ends inside the other. Measure once more.'}
      </Type>
    );
  }
  // Some air above for the arcs and below for the names.
  const inner = side * 0.78;
  const at = (d: Dot): Dot => ({ x: (side - inner) / 2 + d.x * inner, y: d.y * inner });
  const [a, b, spot] = [at(drawn.a), at(drawn.b), at(drawn.spot)];
  const high = Math.max(a.y, b.y) + 58;

  const arc = (middle: Dot, radius: number) => (
    <View
      style={{
        position: 'absolute',
        left: middle.x - radius,
        top: middle.y - radius,
        width: 2 * radius,
        height: 2 * radius,
        borderRadius: radius,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: look.rim,
      }}
    />
  );
  /** A straight line, drawn as a thin box that is turned around its middle. */
  const pull = (from: Dot, to: Dot) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    return (
      <View
        style={{
          position: 'absolute',
          left: (from.x + to.x) / 2 - length / 2,
          top: (from.y + to.y) / 2 - 1.5,
          width: length,
          height: 3,
          backgroundColor: look.press,
          transform: [{ rotate: `${Math.atan2(to.y - from.y, to.x - from.x)}rad` }],
        }}
      />
    );
  };
  const point = (d: Dot, tape: Tape, end: boolean) => (
    <>
      <View
        style={{
          position: 'absolute',
          left: d.x - 7,
          top: d.y - 7,
          width: 14,
          height: 14,
          backgroundColor: look.ink,
        }}
      />
      <View
        style={{
          position: 'absolute',
          ...(end
            ? { right: Math.max(4, Math.min(side - LABEL - 4, side - d.x - 14)) }
            : { left: Math.max(4, Math.min(side - LABEL - 4, d.x - 14)) }),
          top: d.y + 11,
          maxWidth: LABEL,
          backgroundColor: look.panel,
        }}
      >
        <Type
          cut="small"
          numberOfLines={2}
          maxFontSizeMultiplier={1.4}
          style={{ textAlign: end ? 'right' : 'left', fontWeight: '700' }}
        >
          {`${sayLength(tape.length, system)}\n${tape.from}`}
        </Type>
      </View>
    </>
  );
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Sketch: ${sayLength(first.length, system)} from ${first.from}, ${sayLength(second.length, system)} from ${second.from}.`}
      onLayout={(e) => setSide(Math.min(420, e.nativeEvent.layout.width))}
      style={{ alignItems: 'center' }}
    >
      {side === 0 ? null : (
        <View style={{ width: side, height: high, overflow: 'hidden', direction: 'ltr' }}>
          {arc(a, drawn.ra * inner)}
          {arc(b, drawn.rb * inner)}
          {pull(a, spot)}
          {pull(b, spot)}
          {point(a, first, a.x > b.x)}
          {point(b, second, a.x <= b.x)}
          <View style={{ position: 'absolute', left: spot.x - 18, top: Math.max(0, spot.y - 18) }}>
            <PartPlate part={part.part} size={36} />
          </View>
        </View>
      )}
      <Type cut="small" hue="soft" style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
        {drawn.scaled ? 'To scale.' : 'A sketch, not to scale.'} It may lie on either side of the
        line.
      </Type>
    </View>
  );
}
