import { Pressable, View } from 'react-native';
import type { Lot } from '../domain/lots.ts';
import type { WeightUnit } from '../domain/types.ts';
import { formatWeight } from '../domain/weight.ts';
import { Mark } from './kit.tsx';
import { CORNER, usePaint } from './theme.ts';
import { Glyph, Stamp, Text } from './type.tsx';

/**
 * A lot drawn as the tag tied to its crate: a punched hole at the leading end, the code stamped large, the crop
 * and day beneath, and at the far end what is still waiting for a destination.
 */
export function LotTag({
  lot,
  code,
  crop,
  when,
  unit,
  onPress,
}: {
  lot: Lot;
  code: string;
  crop: string;
  when: string;
  unit: WeightUnit;
  onPress: () => void;
}) {
  const p = usePaint();
  const left = formatWeight(lot.leftG, unit);
  const state = lot.leftG > 0 ? `${left} not sent` : 'all sent';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Lot ${code.split('').join(' ')}, ${crop}, ${when}, ${formatWeight(lot.netG, unit)}, ${state}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 76,
        paddingVertical: 10,
        paddingHorizontal: 12,
        backgroundColor: pressed ? p.press : p.sheet,
        borderWidth: 1,
        borderColor: p.rule,
        borderRadius: CORNER,
        borderStartWidth: 5,
        borderStartColor: lot.leftG > 0 ? p.tag : p.leaf,
      })}
    >
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          borderWidth: 1.5,
          borderColor: p.soil,
          backgroundColor: p.paper,
        }}
      />
      <View style={{ flex: 1, gap: 3 }}>
        <Stamp size={22} color={p.ink}>
          {code}
        </Stamp>
        <Text
          numberOfLines={1}
          style={{ color: p.faded, fontSize: 15 }}
        >{`${crop} · ${when} · ${formatWeight(lot.netG, unit)}`}</Text>
      </View>
      {lot.leftG > 0 ? (
        <Mark tone="tag" icon="clock">{`${left} left`}</Mark>
      ) : (
        <Mark tone="leaf" icon="done">
          All sent
        </Mark>
      )}
      <Glyph name="chevronRight" size={14} color={p.faded} />
    </Pressable>
  );
}
