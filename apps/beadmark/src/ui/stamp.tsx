import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { useReducedMotion } from './motion';
import { fonts } from './theme';

const SIZES = { small: 15, medium: 22, large: 60 } as const;

/**
 * A rotated, bordered stamp word. With `animate` it scales from 1.15 to 1 over 160 ms when it appears
 * (native driver); with reduced motion it simply appears.
 */
export function Stamp({ word, color, size = 'medium', animate = false }: {
  word: string; color: string; size?: keyof typeof SIZES; animate?: boolean;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(animate && !reduced ? 1.15 : 1)).current;
  useEffect(() => {
    if (!animate || reduced) {
      scale.setValue(1);
      return;
    }
    scale.setValue(1.15);
    Animated.timing(scale, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [animate, reduced, scale]);
  const fontSize = SIZES[size];
  return (
    <Animated.View
      accessible={false}
      style={[styles.box, { borderColor: color, borderWidth: size === 'large' ? 6 : 3, transform: [{ rotate: '-4deg' }, { scale }] }]}
    >
      <Text style={[styles.word, { color, fontSize, lineHeight: fontSize * 1.15 }]} numberOfLines={1}>{word}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 2 },
  word: { fontFamily: fonts.stamp, fontWeight: '900', letterSpacing: 2 },
});
