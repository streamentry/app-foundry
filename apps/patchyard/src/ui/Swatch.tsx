import { Pressable, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Fabric } from '../core/plan.ts';
import { tapped } from '../feedback.ts';
import { Txt } from './kit.tsx';
import { fabricColors } from './palette.ts';
import { usePalette } from './theme.ts';

const TEETH = 5;

/** A piece of cloth with a pinked lower edge and the fabric's letter. */
export function Swatch({
  fabric,
  size = 40,
}: {
  fabric: Pick<Fabric, 'id' | 'swatch'>;
  size?: number;
}) {
  const { cloth, letter } = fabricColors[fabric.swatch];
  const tooth = size / TEETH;
  const side = tooth / Math.SQRT2;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <View
        style={{
          height: size - tooth / 2,
          backgroundColor: cloth,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
        }}
      >
        <Txt size={size * 0.42} figure maxFontSizeMultiplier={1.2} style={{ color: letter }}>
          {fabric.id.toUpperCase()}
        </Txt>
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          start: 0,
          width: size,
          height: tooth,
          flexDirection: 'row',
        }}
      >
        {Array.from({ length: TEETH }, (_, i) => (
          <View
            key={i}
            style={{ width: tooth, height: tooth, alignItems: 'center', justifyContent: 'center' }}
          >
            <View
              style={{
                width: side,
                height: side,
                backgroundColor: cloth,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Chooses one of the plan's fabrics by swatch, letter and name. */
export function FabricPicker({
  name,
  fabrics,
  value,
  onChange,
}: {
  name: string;
  fabrics: readonly Fabric[];
  value: string;
  onChange: (id: string) => void;
}) {
  const p = usePalette();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={name}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
    >
      {fabrics.map((f) => {
        const on = f.id === value;
        return (
          <Pressable
            key={f.id}
            onPress={() => {
              if (!on) {
                tapped();
                onChange(f.id);
              }
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`Fabric ${f.id.toUpperCase()}, ${f.name}`}
            style={({ pressed }) => ({
              width: 56,
              height: 56,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderColor: on ? p.ink : 'transparent',
              backgroundColor: pressed ? p.press : 'transparent',
            })}
          >
            <Swatch fabric={f} />
            {on ? (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  end: -4,
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: p.ink,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="check" size={12} color={p.panel} weight="bold" />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
