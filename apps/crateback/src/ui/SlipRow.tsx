import { useState } from 'react';
import { View } from 'react-native';
import type { SlipLine, SlipRow as Row, Way } from '../domain/door.ts';
import { count } from '../domain/words.ts';
import { PlainButton } from './controls.tsx';
import { CountCell } from './CountCell.tsx';
import { Mark, Say } from './Say.tsx';

/** One crate type on the door slip: OUT and BACK side by side, what the customer will hold, and Lost behind its chip. */
export function SlipRow({
  row,
  line,
  onBump,
  onPad,
}: {
  row: Row;
  line: SlipLine;
  onBump: (way: Way, by: 1 | -1) => void;
  onPad: (way: Way) => void;
}) {
  const [asked, setAsked] = useState(false);
  const { type, held, after, canOut } = row;
  const lostOpen = asked || line.lost > 0;
  const cell = (way: Way, canAdd = true) => (
    <CountCell
      crate={type.name}
      way={way}
      value={line[way]}
      canAdd={canAdd}
      onBump={(by) => onBump(way, by)}
      onPad={() => onPad(way)}
    />
  );
  return (
    <View style={{ gap: 8, paddingVertical: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Say kind="name">{type.name}</Say>
          <View
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={
              after === held ? `Holds ${held}` : `Holds ${held}, will hold ${after}`
            }
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <Say kind="head" tone="faint">
              Holds
            </Say>
            <Say kind="count" style={{ flexShrink: 1 }}>
              {count(held)}
            </Say>
            {after === held ? null : (
              <>
                <Mark name="becomes" size={14} tone="faint" />
                <Say kind="count" tone={after < 0 ? 'wait' : 'ink'} style={{ flexShrink: 1 }}>
                  {count(after)}
                </Say>
                {after < 0 ? <Mark name="warning" size={16} tone="wait" /> : null}
              </>
            )}
          </View>
        </View>
        {lostOpen ? null : (
          <PlainButton
            label="Lost"
            icon="void"
            tone="faint"
            spoken={`${type.name}: count lost crates`}
            onPress={() => setAsked(true)}
          />
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {cell('out', canOut)}
        {cell('back')}
      </View>
      {lostOpen ? <View style={{ flexDirection: 'row' }}>{cell('lost')}</View> : null}
    </View>
  );
}
