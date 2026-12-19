import React, { memo, useState, type ReactNode } from 'react';
import { Animated, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { moves, cycle, cueAt, keyFraction } from './core.ts';
import { blinkTrack, track, useLoop, useReduceMotion } from './motion';
import { rigs, type Channel, type Rig } from './rigs';

const ink = '#203C38',
  skin = '#C3764D',
  red = '#D95232',
  green = '#276554',
  leaf = '#71946B',
  cream = '#FFF9EB',
  cue = '#276554';
type Style = Animated.WithAnimatedValue<ViewStyle>;
type Transform = Style['transform'];
type Num = Animated.AnimatedInterpolation<number> | Animated.Value | number;
type Deg = Animated.AnimatedInterpolation<string> | string;
const W = 320,
  H = 200,
  IDLE = 10000;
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
function A({ v, style }: { v: ViewStyle; style: Style }) {
  return <Animated.View style={[v, style]} />;
}
/** A full-canvas layer that rotates and scales around a joint, so children keep canvas coordinates. */
function G({ o, t, children }: { o: [number, number]; t: Transform; children: ReactNode }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: W,
        height: H,
        transformOrigin: [o[0], o[1], 0],
        transform: t,
      }}
    >
      {children}
    </Animated.View>
  );
}
type Kit = {
  num: (c: Channel, fallback?: number) => Num;
  deg: (c: Channel) => Deg;
  map: (c: Channel, f: (v: number) => number, fallback: number) => Num;
  degMap: (c: Channel, f: (v: number) => number) => Deg;
  t: Animated.Value;
  eyes: Num;
  rig: Rig;
};
/** `still` holds the eyes open: a still frame must never land mid-blink. */
function useKit(t: Animated.Value, move: number, still: boolean): Kit {
  const m = moves[move];
  const rig = rigs[move] ?? { channels: {} };
  const [pose] = useState(() =>
    t.interpolate(m ? track(m.start, m.phases) : { inputRange: [0, 1], outputRange: [0, 1] }),
  );
  const [eyes] = useState(() =>
    t.interpolate(
      m && m.phases.some((p) => p.blink)
        ? blinkTrack(m.phases)
        : { inputRange: [0, 0.47, 0.5, 0.53, 1], outputRange: [1, 1, 0.12, 1, 1] },
    ),
  );
  const make = <T extends number | string>(c: Channel, f: (v: number) => T, fallback: T) => {
    const keys = rig.channels[c];
    if (!keys) return fallback;
    return pose.interpolate<T>({
      inputRange: [...keys[0]],
      outputRange: keys[1].map(f),
      extrapolate: 'clamp',
    });
  };
  return {
    num: (c, fallback = 0) => make(c, (v) => v, fallback),
    deg: (c) => make(c, (v) => v + 'deg', '0deg'),
    map: (c, f, fallback) => make(c, f, fallback),
    degMap: (c, f) => make(c, (v) => f(v) + 'deg', '0deg'),
    t,
    eyes: still ? 1 : eyes,
    rig,
  };
}
const wave = (t: Animated.Value, peak: number, low: number, high: number) =>
  t.interpolate({
    inputRange: [0, Math.max(0.001, peak - 0.12), peak, Math.min(0.999, peak + 0.16), 1],
    outputRange: [low, low, high, low, low],
  });

function Scenery({ t, idle }: { t: Animated.Value; idle: boolean }) {
  return (
    <>
      <Box v={piece(153, 12, 137, 124, '#FFF4D9', 14)} />
      <A
        v={piece(197, 12, 80, 80, '#FFE1A1', 40)}
        style={{
          opacity: idle
            ? t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.35, 0.8, 0.35] })
            : 0.5,
          transform: [
            {
              scale: idle
                ? t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.94, 1.06, 0.94] })
                : 1,
            },
          ],
        }}
      />
      <Box v={piece(209, 24, 56, 56, '#FFB147', 28)} />
      <Box v={piece(153, 73, 137, 44, '#A8CAAF', 18)} />
      <Box v={piece(185, 62, 105, 59, '#88B29C', 27)} />
      <Box v={piece(270, 72, 3, 10, '#4F7A5C')} />
      <Box v={piece(263, 59, 17, 17, '#5E8B69', 9)} />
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
        <Animated.View
          key={i}
          style={{
            ...piece(x!, y!, 15, 42, i % 2 ? leaf : green, 14),
            transformOrigin: 'bottom',
            transform: [
              {
                rotate: idle
                  ? t.interpolate({
                      inputRange: [0, 0.25, 0.5, 0.75, 1],
                      outputRange: [0, 1, 0, -1, 0].map((s) => a! + s * (i % 2 ? 2 : -2) + 'deg'),
                    })
                  : a + 'deg',
              },
            ],
          }}
        />
      ))}
      <Box v={piece(19, 135, 40, 41, '#C57743', 9)} />
      <Box v={piece(15, 132, 48, 9, '#ECA564', 3)} />
    </>
  );
}

function Arm({ side, k }: { side: -1 | 1; k: Kit }) {
  const right = side === 1;
  const ox = right ? 163 : 100;
  const p = right ? 'ar' : 'al';
  const kind = k.rig.arms ?? 'rest';
  return (
    <G
      o={[ox + 11, 59]}
      t={[
        { translateX: k.num(`${p}x`) },
        { translateY: k.num(`${p}y`) },
        { rotate: k.deg(`${p}rot`) },
        { scale: k.num(`${p}sc`, 1) },
      ]}
    >
      <View style={piece(ox, 55, 22, 72, 'transparent')}>
        <Box
          v={piece(
            0,
            0,
            22,
            46,
            '#B83F29',
            11,
            side * (kind === 'folded' ? 10 : kind === 'raised' ? 14 : -10),
          )}
        />
        {kind === 'folded' ? (
          <>
            <Box v={piece(right ? -35 : 1, 15, 57, 16, skin, 9, side * 26)} />
            <Box v={piece(right ? -39 : 44, 3, 17, 17, skin, 9)} />
          </>
        ) : kind === 'raised' ? (
          <View style={piece(right ? 6 : -5, 0, 21, 45, 'transparent')}>
            <Box v={piece(3, 14, 15, 30, skin, 8)} />
            <Box v={piece(0, -1, 21, 24, '#DC925F', 9)} />
            {[0, 1, 2, 3].map((i) => (
              <Animated.View
                key={i}
                style={{
                  ...piece(1 + i * 5, -13, 4, 19, '#DC925F', 3),
                  transformOrigin: [2, 17, 0],
                  transform: [
                    { rotate: k.degMap('spread', (v) => v * (i - 1.5) * 11) },
                    { scaleY: k.num('curl', 1) },
                  ],
                }}
              />
            ))}
          </View>
        ) : kind === 'palms' ? (
          <>
            <Box v={piece(right ? 9 : -3, 33, 16, 24, skin, 8, side * -7)} />
            <Animated.View
              style={{
                ...piece(right ? 4 : -6, 52, 24, 15, '#B96A43', 8),
                transform: [{ scaleX: k.map('flip', (v) => Math.max(0.15, Math.abs(v)), 1) }],
              }}
            >
              <Animated.View
                style={{
                  ...piece(0, 0, 24, 15, '#EDB58A', 8),
                  opacity: k.map('flip', (v) => (v > 0 ? 1 : 0), 0),
                }}
              >
                <Box v={piece(6, 6, 12, 2, '#C98257', 1)} />
              </Animated.View>
            </Animated.View>
          </>
        ) : (
          <>
            <Box v={piece(right ? 9 : -3, 33, 16, 28, skin, 8, side * -7)} />
            <Box v={piece(right ? 12 : -6, 54, 15, 15, skin, 7)} />
          </>
        )}
      </View>
    </G>
  );
}

function Cues({ k }: { k: Kit }) {
  const { rig, t } = k;
  const trail = (side: -1 | 1) => {
    // Waist trails sit clear of the chair back so they read against the wall.
    const y = rig.trails === 'waist' ? 92 : 20;
    const x = side < 0 ? (rig.trails === 'waist' ? 74 : 106) : rig.trails === 'waist' ? 206 : 176;
    return (
      <Animated.View
        style={{
          ...piece(0, 0, W, H, 'transparent'),
          opacity: k.num(side < 0 ? 'trailL' : 'trailR'),
        }}
      >
        {[0, 1, 2].map((i) => (
          <Box
            key={i}
            v={
              rig.trails === 'waist'
                ? piece(x + side * i * 10, y + i, 7 - i, 7 - i, cue, 4)
                : piece(x + side * i * 3, y + i * 9, 7 - i, 7 - i, cue, 4)
            }
          />
        ))}
      </Animated.View>
    );
  };
  return (
    <>
      {rig.trails && trail(-1)}
      {rig.trails && trail(1)}
      {rig.marks &&
        [-1, 1].map((s) => (
          <A
            key={s}
            v={piece(s < 0 ? 102 : 172, 40, 12, 4, cue, 2, s * 22)}
            style={{
              opacity: k.num('marks'),
              transform: [
                { translateY: k.map('marks', (v) => v * 4, 0) },
                { rotate: s * 22 + 'deg' },
              ],
            }}
          />
        ))}
      {rig.sight && (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <A
              key={i}
              v={piece(165 + i * 16, 34 + i * 5.5, 4, 4, cue, 2)}
              style={{ opacity: wave(t, 0.12 + i * 0.12, 0.2, 0.9) }}
            />
          ))}
          <A
            v={{ ...piece(256, 52, 31, 31, 'transparent', 16), borderWidth: 2, borderColor: cue }}
            style={{
              transform: [
                { scale: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.9, 1.1, 0.9] }) },
              ],
            }}
          />
        </>
      )}
      {rig.orbit && (
        <>
          <View
            style={{
              ...piece(176, 4, 24, 24, 'transparent', 12),
              borderWidth: 2,
              borderColor: cue,
              opacity: 0.45,
            }}
          />
          <A
            v={piece(185, 13, 6, 6, '#D95232', 3)}
            style={{ transform: [{ translateX: k.num('ox') }, { translateY: k.num('oy') }] }}
          />
        </>
      )}
    </>
  );
}

function Front({ k }: { k: Kit }) {
  const { num, deg } = k;
  return (
    <>
      <Box v={piece(90, 62, 106, 80, green, 20)} />
      <Box v={piece(89, 130, 110, 11, ink, 5)} />
      {[0, 1].map((i) => (
        <View key={i}>
          <Box v={piece(94 + i * 94, 135, 5, 44, ink)} />
          <Box v={piece(108 + i * 43, 114, 26, 57, ink, 12, i ? -5 : 5)} />
          <Box v={piece(99 + i * 52, 165, 34, 13, '#FFFEED', 9)} />
        </View>
      ))}
      <G
        o={[143, 120]}
        t={[
          { translateX: num('ux') },
          { translateY: num('uy') },
          { rotate: deg('urot') },
          { scaleX: num('usx', 1) },
        ]}
      >
        <G o={[143, 86]} t={[{ scaleX: num('tsx', 1) }]}>
          <Box v={piece(105, 54, 75, 65, red, 20)} />
        </G>
        <Box v={piece(135, 40, 16, 22, skin, 9)} />
        <G
          o={[143, 52]}
          t={[{ translateX: num('hx') }, { translateY: num('hy') }, { rotate: deg('hrot') }]}
        >
          <Box v={piece(120, 8, 45, 42, ink, 21)} />
          <Box v={piece(112, 11, 22, 22, ink, 12)} />
          <A v={piece(120, 28, 8, 11, skin, 4)} style={{ opacity: num('earL', 1) }} />
          <A v={piece(158, 28, 8, 11, skin, 4)} style={{ opacity: num('earR', 1) }} />
          <Box v={piece(125, 15, 36, 37, skin, 17)} />
          <Box v={piece(125, 10, 30, 12, ink, 8, -15)} />
          <Animated.View
            style={{
              ...piece(130, 28, 28, 18, 'transparent'),
              transform: [{ translateX: num('fx') }, { translateY: num('fy') }],
            }}
          >
            <Animated.View
              style={{ ...piece(0, 0, 28, 5, 'transparent'), transform: [{ scaleY: k.eyes }] }}
            >
              <Box v={piece(1, 0, 4, 4, ink, 2)} />
              <Box v={piece(20, 0, 4, 4, ink, 2)} />
            </Animated.View>
            <Box v={piece(10, 3, 4, 6, '#A65B36', 2)} />
            <Box v={piece(8, 12, 9, 2, ink, 2)} />
          </Animated.View>
        </G>
        <Arm side={-1} k={k} />
        <Arm side={1} k={k} />
      </G>
      <Cues k={k} />
    </>
  );
}

function Side({ k, kind }: { k: Kit; kind: 'idle' | 'point' | 'raise' }) {
  const { num, deg, t } = k;
  const idle = kind === 'idle';
  const foot = (x: number, y: number, w: number, c: string) => (
    <G o={[x + w - 3, y + 7]} t={[{ translateY: num('shin') }, { rotate: deg('heel') }]}>
      <G o={[x + 3, y + 7]} t={[{ rotate: deg('toe') }]}>
        <Box v={piece(x, y, w, 14, c, 8)} />
      </G>
    </G>
  );
  return (
    <>
      <Box v={piece(76, 74, 18, 67, green, 10, -12)} />
      <Box v={piece(82, 132, 74, 11, green, 6)} />
      <Box v={piece(92, 140, 6, 39, ink, 3, 10)} />
      <Box v={piece(141, 140, 6, 39, ink, 3, -10)} />
      <Box v={piece(104, 112, 83, 22, ink, 11, 5)} />
      {kind === 'point' ? (
        <>
          <Box v={piece(186, 113, 20, 62, ink, 9, -43)} />
          <G o={[212, 169]} t={[{ rotate: deg('foot') }]}>
            <Box v={piece(208, 162, 38, 14, cream, 8)} />
          </G>
        </>
      ) : (
        <>
          <A
            v={piece(167, 119, 20, 51, ink, 9, -5)}
            style={{ transform: [{ translateY: num('shin') }, { rotate: '-5deg' }] }}
          />
          {foot(170, 162, 38, cream)}
        </>
      )}
      <Box v={piece(104, 114, 65, 22, '#264B47', 11)} />
      <A
        v={piece(148, 118, 21, 50, '#264B47', 10, 8)}
        style={{ transform: [{ translateY: num('shin') }, { rotate: '8deg' }] }}
      />
      {kind === 'point' ? <Box v={piece(143, 163, 35, 14, cream, 8)} /> : foot(143, 163, 35, cream)}
      <G
        o={[123, 125]}
        t={[
          {
            translateY: idle
              ? t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, -1.5, 0] })
              : 0,
          },
          {
            scaleY: idle
              ? t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.02, 1] })
              : 1,
          },
        ]}
      >
        <Box v={piece(100, 63, 46, 62, red, 18, 6)} />
        <Box v={piece(118, 48, 16, 24, skin, 7, 7)} />
        <View style={piece(106, 12, 56, 49, 'transparent')}>
          <Box v={piece(8, 6, 33, 39, skin, 15, 5)} />
          <Box v={piece(35, 24, 10, 8, skin, 3, 30)} />
          <Box v={piece(0, 0, 37, 22, ink, 15, -12)} />
          <Box v={piece(1, 8, 17, 30, ink, 8, -12)} />
          <Box v={piece(-8, 2, 20, 20, ink, 12)} />
          <Box v={piece(12, 23, 9, 11, '#E09765', 6)} />
          <A v={piece(32, 19, 4, 4, ink, 2)} style={{ transform: [{ scaleY: k.eyes }] }} />
          <Box v={piece(24, 16, 20, 1, ink)} />
        </View>
        {kind === 'point' ? (
          <>
            <Box v={piece(107, 70, 19, 41, '#B7442C', 10, 13)} />
            <Box v={piece(98, 101, 13, 34, skin, 6, 5)} />
            <Box v={piece(95, 126, 22, 10, skin, 5)} />
          </>
        ) : (
          <View style={piece(105, 67, 68, 52, 'transparent')}>
            <Box v={piece(7, 1, 19, 43, '#B7442C', 11, -18)} />
            <Box v={piece(13, 31, 43, 16, '#ED6841', 9, 5)} />
            <Box v={piece(52, 36, 23, 10, skin, 6)} />
          </View>
        )}
      </G>
      <Box v={piece(154, 113, 144, 8, '#976039', 3)} />
      <Box v={piece(273, 120, 8, 59, '#865634', 2)} />
      <Box v={piece(183, 107, 47, 6, ink, 3)} />
      <Box v={piece(227, 76, 7, 38, ink, 3, 17)} />
      {idle &&
        [0, 1].map((i) => {
          const o = i * 0.25;
          return (
            <A
              key={i}
              v={piece(255 + i * 7, 79 - i * 3, 4, 11, '#FFFFFF', 2)}
              style={{
                opacity: t.interpolate({
                  inputRange: [0, o + 0.001, o + 0.15, o + 0.3, o + 0.45, o + 0.6, 1],
                  outputRange: [0, 0, 0.75, 0, 0.75, 0, 0],
                }),
                transform: [
                  {
                    translateY: t.interpolate({
                      inputRange: [0, o + 0.001, o + 0.3, o + 0.3001, o + 0.6, 1],
                      outputRange: [4, 4, -8, 4, -8, -8],
                    }),
                  },
                ],
              }}
            />
          );
        })}
      <Box v={piece(252, 93, 20, 20, '#FFB147', 4)} />
      <View
        style={{
          ...piece(266, 96, 13, 13, 'transparent', 8),
          borderWidth: 3,
          borderColor: '#FFB147',
        }}
      />
      <Cues k={k} />
    </>
  );
}

/** Memoized: it re-renders only when the move, pause state or still frame changes, not on every timer tick. */
const Scene = memo(function Scene({
  move,
  startAt,
  still,
}: {
  move: number;
  startAt: number | null;
  still: number | null;
}) {
  const m = moves[move];
  const [mounted] = useState(Date.now);
  const t = useLoop(m ? cycle(m) : IDLE, m ? startAt : mounted, still);
  const k = useKit(t, move, still !== null);
  const area = m?.area ?? -1;
  return (
    <>
      <Scenery t={t} idle={!m && still === null} />
      {area >= 0 && area < 5 ? (
        <Front k={k} />
      ) : (
        <Side k={k} kind={!m ? 'idle' : m.title === 'Point and flex' ? 'point' : 'raise'} />
      )}
    </>
  );
});

/** The desk scene. `move` -1 is the resting picture; `startAt` null pauses the demonstration. */
export function Room({ move = -1, startAt = null }: { move?: number; startAt?: number | null }) {
  const { height, width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const m = moves[move];
  // Under Reduce Motion the figure holds the pose of the current beat and swaps without moving.
  const still = !reduce
    ? null
    : !m
      ? 0
      : startAt === null
        ? keyFraction(m)
        : keyFraction(m, cueAt(m, Date.now() - startAt));
  const room = Math.min(width, 540) - 36;
  const cap = move < 0 ? 1.45 : height < 680 ? 0.68 : height < 860 ? 1 : height < 1000 ? 1.2 : 1.42;
  const scale = Math.min(cap, room / W);
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: (H - 2) * scale,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        backgroundColor: '#D8E9DC',
        borderRadius: 26,
      }}
    >
      <View style={{ width: W, height: H, transform: [{ scale }] }}>
        <Scene key={move} move={move} startAt={startAt} still={still} />
      </View>
    </View>
  );
}
