import { Pressable, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { CutLine } from '../core/cutlist.ts';
import { stripMarks } from '../core/drawing.ts';
import { sizeText, spokenSize, type System } from '../core/measure.ts';
import { cutDetail, cutTitle } from '../core/words.ts';
import { Txt } from './kit.tsx';
import { usePalette } from './theme.ts';

/** One strip across the fabric, to scale: the pieces in the cloth's color, the leftover end empty. */
export function StripBar({
  line,
  usable,
  color,
  faded,
}: {
  line: CutLine;
  usable: number;
  color: string;
  faded?: boolean;
}) {
  const p = usePalette();
  const { pieces, rest } = stripMarks(line, usable);
  return (
    <View
      style={{
        height: 20,
        flexDirection: 'row',
        gap: 2,
        borderRadius: 3,
        borderWidth: 1,
        borderColor: p.edge,
        overflow: 'hidden',
        direction: 'ltr',
        opacity: faded ? 0.45 : 1,
      }}
    >
      {pieces.map((w, i) => (
        <View key={i} style={{ flex: w, backgroundColor: color }} />
      ))}
      {rest > 0.004 ? <View style={{ flex: rest }} /> : null}
    </View>
  );
}

/** A line of the cutting list. The whole row is the check box. */
export function CutRow({
  line,
  fabric,
  system,
  usable,
  color,
  cut,
  next,
  onToggle,
}: {
  line: CutLine;
  fabric: string;
  system: System;
  usable: number;
  color: string;
  cut: boolean;
  next: boolean;
  onToggle: () => void;
}) {
  const p = usePalette();
  const trim =
    line.trimTo === null ? null : `Sewn triangle units measure ${sizeText(line.trimTo, system)}`;
  const spoken = `${fabric}: ${cutTitle(line, system, spokenSize)}. ${cutDetail(line, system)}${next ? '. Next cut' : ''}`;
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: cut }}
      accessibilityLabel={spoken}
      accessibilityHint={trim ?? undefined}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 12,
        paddingVertical: 10,
        paddingHorizontal: 10,
        marginHorizontal: -10,
        borderRadius: 12,
        backgroundColor: pressed ? p.press : 'transparent',
      })}
    >
      <View style={{ paddingTop: 1 }}>
        <Icon
          name={cut ? 'done' : 'todo'}
          size={26}
          color={cut ? p.done : next ? p.marker : p.edge}
        />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Txt size={20} figure tone={cut ? 'soft' : 'ink'}>
          {cutTitle(line, system)}
        </Txt>
        <StripBar line={line} usable={usable} color={color} faded={cut} />
        <Txt size={15} tone="soft">
          {cutDetail(line, system)}
        </Txt>
        {trim ? (
          <Txt size={15} tone="soft">
            {trim}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}
