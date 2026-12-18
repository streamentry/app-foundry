import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions, AccessibilityInfo, Animated, Easing } from 'react-native';

const rangeFingers = [0, 1, 2, 3];
const ink = '#203C38',
  skin = '#C3764D',
  red = '#D95232',
  green = '#276554',
  leaf = '#71946B';
function piece(x: number, y: number, w: number, h: number, c: string, r = 0, deg = 0) {
  return {
    position: 'absolute' as const,
    left: x,
    top: y,
    width: w,
    height: h,
    borderRadius: r,
    backgroundColor: c,
    transform: [{ rotate: deg + 'deg' }],
  };
}
function Box({ v }: { v: ReturnType<typeof piece> }) {
  return <View style={v} />;
}
export function Room({ move = -1, paused = false }: { move?: number; paused?: boolean }) {
  const { height, width } = useWindowDimensions();
  const scale = Math.min(1, (width - 36) / 320, move >= 0 && height < 680 ? 0.68 : 1);
  const [v] = useState(() => new Animated.Value(0));
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((x) => {
        if (live) setReduce(x);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    v.stopAnimation();
    if (paused) return;
    v.setValue(0);
    if (reduce || move < 0) return;
    const phase = (toValue: number) =>
      Animated.timing(v, {
        toValue,
        duration: 2400,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([phase(1), phase(0), phase(-1), phase(0)]));
    loop.start();
    return () => loop.stop();
  }, [move, v, reduce, paused]);
  const swing = (n: number) => v.interpolate({ inputRange: [-1, 0, 1], outputRange: [-n, 0, n] });
  const rotate = (n: number) =>
    v.interpolate({ inputRange: [-1, 0, 1], outputRange: [-n + 'deg', '0deg', n + 'deg'] });
  const focus = [
    [143, 51],
    [105, 67],
    [181, 57],
    [143, 30],
    [142, 98],
    [212, 168],
  ][move];
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: 198 * scale,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        backgroundColor: '#D8E9DC',
        borderRadius: 26,
      }}
    >
      <View style={{ width: 320, height: 200, transform: [{ scale }] }}>
        <Box v={piece(153, 12, 137, 124, '#FFF4D9', 14)} />
        <Box v={piece(209, 24, 56, 56, '#FFB147', 28)} />
        <Box v={piece(153, 73, 137, 44, '#A8CAAF', 18)} />
        <Box v={piece(185, 62, 105, 59, '#88B29C', 27)} />
        <Box v={piece(153, 91, 137, 36, '#BCD5BB', 9)} />
        <Box v={piece(215, 12, 6, 115, '#FDF5DE')} />
        <Box v={piece(153, 65, 137, 5, '#FDF5DE')} />
        <Box v={piece(-100, 149, 540, 80, '#C1DACA')} />
        <Box v={piece(15, 173, 286, 12, '#A1C4AE', 20)} />
        {[
          [-30, 27, 98],
          [26, 43, 89],
          [-48, 16, 115],
          [40, 54, 112],
          [6, 34, 107],
        ].map(([a, x, y], i) => (
          <Box key={i} v={piece(x!, y!, 15, 42, i % 2 ? leaf : green, 14, a)} />
        ))}
        <Box v={piece(19, 135, 40, 41, '#C57743', 9)} />
        <Box v={piece(15, 132, 48, 9, '#ECA564', 3)} />
        {move >= 0 && move !== 5 ? (
          <View style={piece(0, 0, 320, 200, 'transparent')}>
            <Box v={piece(90, 62, 106, 80, green, 20)} />
            <Box v={piece(89, 130, 110, 11, ink, 5)} />
            {[0, 1].map((i) => (
              <View key={i}>
                <Box v={piece(94 + i * 94, 135, 5, 44, ink)} />
                <Box v={piece(108 + i * 43, 114, 26, 57, ink, 12, i ? -5 : 5)} />
                <Box v={piece(99 + i * 52, 165, 34, 13, '#FFFEED', 9)} />
              </View>
            ))}
            <Animated.View
              style={{
                ...piece(0, 0, 290, 140, 'transparent'),
                transform: [
                  {
                    scaleX:
                      move === 4
                        ? v.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.86, 1, 0.86] })
                        : 1,
                  },
                  { translateX: swing(move === 4 ? 10 : 0) },
                ],
              }}
            >
              <Box v={piece(105, 54, 75, 65, red, 20)} />
              <Box v={piece(135, 40, 16, 22, skin, 9)} />
              <Box v={piece(120, 8, 45, 42, ink, 21)} />
              <Box v={piece(112, 11, 22, 22, ink, 12)} />
              <Box v={piece(125, 15, 36, 37, skin, 17)} />
              <Box v={piece(125, 10, 30, 12, ink, 8, -15)} />
              <Animated.View
                style={{
                  ...piece(130, 28, 28, 18, 'transparent'),
                  transform: [{ translateX: swing(move === 0 ? 9 : move === 4 ? 5 : 0) }],
                }}
              >
                <Box v={piece(1, 0, 4, 4, ink, 2)} />
                <Box v={piece(20, 0, 4, 4, ink, 2)} />
                <Box v={piece(10, 3, 4, 6, '#A65B36', 2)} />
                <Box v={piece(8, 12, 9, 2, ink, 2)} />
              </Animated.View>
              {[-1, 1].map((sign) => {
                const right = sign === 1,
                  fold = move === 4,
                  hand = move === 2;
                return (
                  <Animated.View
                    key={sign}
                    style={{
                      ...piece(right ? 163 : 100, 55, 22, 72, 'transparent'),
                      transform: [
                        { translateY: swing(move === 1 ? 4 : 0) },
                        { translateX: swing(move === 1 ? sign * 4 : 0) },
                      ],
                    }}
                  >
                    <Box
                      v={piece(0, 0, 22, 46, '#B83F29', 11, sign * (fold ? 10 : hand ? 14 : -10))}
                    />
                    {fold ? (
                      <>
                        <Box v={piece(right ? -35 : 1, 15, 57, 16, skin, 9, sign * 26)} />
                        <Box v={piece(right ? -39 : 44, 3, 17, 17, skin, 9)} />
                      </>
                    ) : hand ? (
                      <View style={piece(right ? 6 : -5, 0, 21, 45, 'transparent')}>
                        <Box v={piece(3, 14, 15, 30, skin, 8)} />
                        <Box v={piece(0, -1, 21, 24, '#DC925F', 9)} />
                        {rangeFingers.map((i) => (
                          <Animated.View
                            key={i}
                            style={{
                              ...piece(1 + i * 5, -13, 4, 19, '#DC925F', 3),
                              transform: [{ rotate: rotate((i - 1.5) * 10) }],
                            }}
                          />
                        ))}
                      </View>
                    ) : (
                      <>
                        <Box v={piece(right ? 9 : -3, 33, 16, 28, skin, 8, sign * -7)} />
                        <Box v={piece(right ? 12 : -6, 54, 15, 15, skin, 7)} />
                      </>
                    )}
                  </Animated.View>
                );
              })}
            </Animated.View>
            {move === 3 && (
              <View style={piece(188, 42, 85, 12, 'transparent')}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Box key={i} v={piece(i * 13, 0, 5, 5, green, 3)} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <>
            <Box v={piece(76, 74, 18, 67, green, 10, -12)} />
            <Box v={piece(82, 132, 74, 11, green, 6)} />
            <Box v={piece(92, 140, 6, 39, ink, 3, 10)} />
            <Box v={piece(141, 140, 6, 39, ink, 3, -10)} />
            <Box v={piece(104, 112, 83, 22, ink, 11, 5)} />
            <Box
              v={piece(
                move === 5 ? 186 : 167,
                move === 5 ? 113 : 119,
                20,
                move === 5 ? 62 : 51,
                ink,
                9,
                move === 5 ? -43 : -5,
              )}
            />
            <Animated.View
              style={{
                ...piece(move === 5 ? 208 : 170, 162, 38, 14, '#FFF9EB', 8),
                transform: [{ rotate: rotate(move === 5 ? 18 : 0) }],
              }}
            />
            <Box v={piece(104, 114, 65, 22, '#264B47', 11)} />
            <Box v={piece(148, 118, 21, 50, '#264B47', 10, 8)} />
            <Box v={piece(143, 163, 35, 14, '#FFF9EB', 8)} />
            <Animated.View
              style={{
                ...piece(0, 0, 220, 126, 'transparent'),
                transform: [{ translateX: swing(move === 4 ? 7 : 0) }],
              }}
            >
              <Box v={piece(100, 63, 46, 62, red, 18, 6)} />
              <Box v={piece(118, 48, 16, 24, skin, 7, 7)} />
              <Animated.View
                style={{
                  ...piece(106, 12, 56, 49, 'transparent'),
                  transform: [{ translateX: swing(move === 0 ? 6 : 0) }],
                }}
              >
                <Box v={piece(8, 6, 33, 39, skin, 15, 5)} />
                <Box v={piece(35, 24, 10, 8, skin, 3, 30)} />
                <Box v={piece(0, 0, 37, 22, ink, 15, -12)} />
                <Box v={piece(1, 8, 17, 30, ink, 8, -12)} />
                <Box v={piece(-8, 2, 20, 20, ink, 12)} />
                <Box v={piece(12, 23, 9, 11, '#E09765', 6)} />
                <Box v={piece(32, 19, 4, 4, ink, 2)} />
                <Box v={piece(24, 16, 20, 1, ink)} />
              </Animated.View>
              {move === 5 ? (
                <>
                  <Box v={piece(107, 70, 19, 41, '#B7442C', 10, 13)} />
                  <Box v={piece(98, 101, 13, 34, skin, 6, 5)} />
                  <Box v={piece(95, 126, 22, 10, skin, 5)} />
                </>
              ) : (
                <Animated.View
                  style={{
                    ...piece(105, 67, 68, 52, 'transparent'),
                    transform: [
                      { translateX: swing(move === 1 ? -6 : 0) },
                      { translateY: swing(move === 1 ? 2 : 0) },
                    ],
                  }}
                >
                  <Box v={piece(7, 1, 19, 43, '#B7442C', 11, -18)} />
                  <Box v={piece(13, 31, 43, 16, '#ED6841', 9, 5)} />
                  <Animated.View
                    style={{
                      ...piece(52, 36, 23, 10, skin, 6),
                      transform: [{ rotate: rotate(move === 2 ? 15 : 0) }],
                    }}
                  />
                </Animated.View>
              )}
            </Animated.View>
            <Box v={piece(154, 113, 144, 8, '#976039', 3)} />
            <Box v={piece(273, 120, 8, 59, '#865634', 2)} />
            <Box v={piece(183, 107, 47, 6, ink, 3)} />
            <Box v={piece(227, 76, 7, 38, ink, 3, 17)} />
            <Box v={piece(252, 93, 20, 20, '#FFB147', 4)} />
            <View
              style={{
                ...piece(266, 96, 13, 13, 'transparent', 8),
                borderWidth: 3,
                borderColor: '#FFB147',
              }}
            />
          </>
        )}
        {focus && (
          <Animated.View
            style={{
              ...piece(focus[0]! - 18, focus[1]! - 18, 36, 36, 'transparent', 19),
              borderColor: '#FFFBDE',
              borderWidth: 3,
              transform: [
                { scale: v.interpolate({ inputRange: [-1, 1], outputRange: [0.87, 1.12] }) },
              ],
            }}
          />
        )}
      </View>
    </View>
  );
}
