import React, { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { weekly } from './core.ts';
import { motion, useReduceMotion } from './motion';
import { useTheme } from './theme';

export function Button({
  label,
  act,
  active = false,
  main = false,
  wide = false,
  hint,
  icon,
  iconOnly = false,
}: {
  label: string;
  icon?: IconName;
  iconOnly?: boolean;
  act: () => void;
  active?: boolean;
  main?: boolean;
  wide?: boolean;
  hint?: string;
}) {
  const { c } = useTheme();
  const filled = active || main;
  const color = filled ? c.paper : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint || label}
      accessibilityState={{ selected: active }}
      onPress={act}
      style={({ pressed }) => ({
        minHeight: main ? 60 : 48,
        minWidth: 48,
        paddingHorizontal: 13,
        paddingVertical: 10,
        borderRadius: main ? 22 : 16,
        flexGrow: wide ? 1 : 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: filled ? c.ink : c.card,
        borderWidth: 1,
        borderColor: filled ? c.ink : c.border,
        opacity: pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.97 : 1 }],
        flexDirection: 'row',
        gap: 8,
      })}
    >
      {icon && <Icon name={icon} size={main ? 22 : 19} color={color} weight="semibold" />}
      {!iconOnly && (
        <Text
          style={{
            fontSize: main ? 19 : 16,
            fontWeight: '600',
            color,
            textAlign: 'center',
            flexShrink: 1,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
/** A bar that grows from the baseline when its screen opens; static under Reduce Motion. */
function Bar({ height, color, delay }: { height: number; color: string; delay: number }) {
  const reduce = useReduceMotion();
  const [grow] = useState(() => new Animated.Value(reduce ? 1 : 0));
  useEffect(() => {
    if (reduce) {
      grow.setValue(1);
      return undefined;
    }
    const run = Animated.timing(grow, {
      toValue: 1,
      duration: motion.grow,
      delay,
      easing: motion.settle,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [grow, delay, reduce]);
  return (
    <Animated.View
      style={{
        width: 20,
        height,
        backgroundColor: color,
        borderRadius: 6,
        transformOrigin: 'bottom',
        transform: [{ scaleY: grow }],
      }}
    />
  );
}
export function Week({ history, now }: { history: number[]; now: number }) {
  const { c, styles } = useTheme();
  const days = weekly(now, history),
    max = Math.max(3, ...days.map((d) => d.count)),
    active = days.filter((d) => d.count > 0).length;
  return (
    <View style={styles.panel}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={styles.micro}>LAST SEVEN DAYS</Text>
        <Text style={styles.micro}>
          {active} {active === 1 ? 'DAY' : 'DAYS'} WITH A BREAK
        </Text>
      </View>
      <View style={styles.row}>
        {days.map((d, i) => (
          <View
            key={i}
            accessible
            accessibilityLabel={d.day + ', ' + d.count + (d.count === 1 ? ' break' : ' breaks')}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
          >
            <Text style={styles.strong}>{d.count}</Text>
            <View style={{ height: 42, justifyContent: 'flex-end' }}>
              <Bar
                height={4 + (38 * d.count) / max}
                color={i === 6 ? c.accent : c.bar}
                delay={i * 40}
              />
            </View>
            <Text style={{ color: c.ink }}>{d.day}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
/** Screens settle in with a short rise and fade (opacity only under Reduce Motion). */
export function Enter({
  children,
  style,
  still,
}: {
  children: ReactNode;
  style: StyleProp<ViewStyle>;
  still: boolean;
}) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    const run = Animated.timing(v, {
      toValue: 1,
      duration: reduce ? motion.quick : motion.enter,
      easing: motion.settle,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
    // Runs once per screen; a later Reduce Motion change applies to the next screen.
  }, [v]);
  const rise = reduce ? 0 : 12;
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
/** Completion mark that settles onto the picture after a finished break. */
export function Badge() {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = Animated.timing(v, {
      toValue: 1,
      duration: reduce ? motion.quick : 520,
      delay: reduce ? 0 : 120,
      easing: reduce ? Easing.linear : Easing.out(Easing.back(1.6)),
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [v, reduce]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 14,
        right: 14,
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: '#276554',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: '#FFFDF7',
        opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
        transform: [
          { scale: reduce ? 1 : v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
        ],
      }}
    >
      <Icon name="done" size={28} color="#FFFDF7" weight="bold" />
    </Animated.View>
  );
}
/** Session progress: one dot per 30-second move, the current one drawn as a wider accent pill. */
export function Steps({ count, current }: { count: number; current: number }) {
  const { c } = useTheme();
  if (count < 2) return null;
  return (
    <View
      accessible
      accessibilityLabel={'Move ' + (current + 1) + ' of ' + count}
      style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === current ? 18 : 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: i < current ? c.ink : i === current ? c.accent : 'transparent',
            borderWidth: i > current ? 1.5 : 0,
            borderColor: c.muted,
          }}
        />
      ))}
    </View>
  );
}
