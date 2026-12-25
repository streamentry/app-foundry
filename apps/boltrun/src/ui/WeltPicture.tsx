import { View } from 'react-native';
import { useColors } from './looks.ts';

/** How the strips lie on the cloth: at 45 degrees, or square to it. */
export function WeltPicture({ bias }: { bias: boolean }) {
  const colors = useColors();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: 64,
        direction: 'ltr',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.ink,
        backgroundColor: colors.cloth,
      }}
    >
      {Array.from({ length: bias ? 60 : 5 }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            backgroundColor: i % 2 === 0 ? colors.tape : colors.cloth,
            ...(bias
              ? {
                  left: i * 20 - 60,
                  top: -40,
                  width: 14,
                  height: 150,
                  transform: [{ rotate: '45deg' }],
                }
              : { left: 0, right: 0, top: i * 13, height: 13 }),
          }}
        />
      ))}
    </View>
  );
}
