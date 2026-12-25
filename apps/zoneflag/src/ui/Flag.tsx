import { Text, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { colorOf, face, type Shape } from '../yard/face.ts';
import type { PartKind } from '../yard/types.ts';
import { DARK_RIM, DIGITS, LIGHT_RIM } from './look.ts';

/** Outline of a flag's cloth in a square of `size`. Diamond and drop are turned squares. */
function outline(shape: Shape, size: number): ViewStyle {
  const round = size / 2;
  if (shape === 'disc') return { width: size, height: size, borderRadius: round };
  if (shape === 'square')
    return { width: size * 0.9, height: size * 0.9, borderRadius: size * 0.12 };
  if (shape === 'arch')
    return {
      width: size * 0.9,
      height: size * 0.94,
      borderTopLeftRadius: round,
      borderTopRightRadius: round,
      borderBottomLeftRadius: 2,
      borderBottomRightRadius: 2,
    };
  const turned = { width: size * 0.8, height: size * 0.8, transform: [{ rotate: '45deg' }] };
  // The square corner of the drop points up once it is turned.
  if (shape === 'drop') return { ...turned, borderRadius: size * 0.4, borderTopLeftRadius: 1 };
  return { ...turned, borderRadius: size * 0.08 };
}

/** The cloth of a station's flag. Hollow: known from an earlier walk, not seen in this one. */
export function Cloth({
  no,
  size,
  hollow = false,
}: {
  no: number;
  size: number;
  hollow?: boolean;
}) {
  const { fill, on } = colorOf(no);
  const shape = outline(face(no).shape, size);
  const middle = { position: 'absolute', alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[shape, { backgroundColor: LIGHT_RIM }]} />
      <View
        style={[
          shape,
          {
            position: 'absolute',
            backgroundColor: hollow ? DARK_RIM : fill,
            borderWidth: hollow ? size * 0.12 : 1.5,
            borderColor: hollow ? fill : DARK_RIM,
            borderStyle: hollow ? 'dashed' : 'solid',
          },
          { transform: [...((shape.transform as []) ?? []), { scale: 0.88 }] },
        ]}
      />
      <View style={[middle, { width: size, height: size }]}>
        <Text
          allowFontScaling={false}
          style={{
            color: hollow ? '#FFFFFF' : on,
            fontFamily: DIGITS,
            fontWeight: '900',
            fontSize: size * (no > 9 ? 0.42 : 0.52),
            // Drops and arches carry their weight low.
            marginTop: face(no).shape === 'drop' ? size * 0.08 : 0,
          }}
        >
          {no}
        </Text>
      </View>
    </View>
  );
}

export const PART_ICONS: Readonly<Record<PartKind, IconName>> = {
  valvebox: 'box',
  shutoff: 'valve',
  backflow: 'pipe',
  splice: 'cable',
};

/** A buried part lies flat: a dark plate with its symbol. */
export function PartPlate({ part, size }: { part: PartKind; size: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.2,
        borderWidth: 1.5,
        borderColor: LIGHT_RIM,
        backgroundColor: DARK_RIM,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={PART_ICONS[part]} size={size * 0.58} color="#FFFFFF" weight="semibold" />
    </View>
  );
}

/** The mark of an open problem, in the corner of a flag or a key. */
export function Hurt({ size = 16 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: LIGHT_RIM,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="overdue" size={size - 1} color="#A2280F" weight="bold" />
    </View>
  );
}
