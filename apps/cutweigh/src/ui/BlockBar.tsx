import { useEffect, useState } from 'react';
import { Animated, I18nManager, useWindowDimensions, View } from 'react-native';
import { barOf } from '../domain/bar.ts';
import { spokenBar } from '../domain/spoken.ts';
import type { LineKind, Test } from '../domain/types.ts';
import { useColors, useReducedMotion } from './look.ts';

const STEP = 8;
const GROW_MS = 180;

/** Cuts are solid, by-products stand, waste lies. The shape alone tells them apart. */
export function Pattern({ kind, width }: { kind: LineKind; width: number }) {
  const colors = useColors();
  if (kind === 'cut') return <View style={{ flex: 1, backgroundColor: colors.cut }} />;
  const upright = kind === 'byproduct';
  const count = upright ? Math.ceil(width / STEP) + 1 : 4;
  return (
    <View
      style={{
        flex: 1,
        flexDirection: upright ? 'row' : 'column',
        justifyContent: upright ? 'flex-start' : 'space-evenly',
        gap: upright ? STEP / 2 : 0,
        overflow: 'hidden',
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={
            upright
              ? { width: STEP / 2, backgroundColor: colors.byproduct }
              : { height: 3, backgroundColor: colors.waste }
          }
        />
      ))}
    </View>
  );
}

/** A part that has just been weighed grows out of the edge of the one before it. */
function Part({
  kind,
  size,
  width,
  grows,
}: {
  kind: LineKind;
  size: number;
  width: number;
  grows: boolean;
}) {
  const [scale] = useState(() => new Animated.Value(grows ? 0 : 1));
  useEffect(() => {
    const growth = Animated.timing(scale, { toValue: 1, duration: GROW_MS, useNativeDriver: true });
    growth.start();
    return () => growth.stop();
  }, [scale]);
  return (
    <Animated.View
      style={{
        width: `${size * 100}%`,
        minWidth: 3,
        paddingEnd: 2,
        transformOrigin: I18nManager.isRTL ? 'right' : 'left',
        transform: [{ scaleX: scale }],
      }}
    >
      <Pattern kind={kind} width={size * width} />
    </Animated.View>
  );
}

/** What was weighed beyond the weight that came in: a post, and a row of blocks after it. */
function Beyond({ post }: { post: number }) {
  const colors = useColors();
  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        start: `${post * 100}%`,
        end: 0,
        flexDirection: 'row',
        borderStartWidth: 5,
        borderStartColor: colors.ink,
        backgroundColor: colors.paper,
        overflow: 'hidden',
      }}
    >
      {Array.from({ length: 24 }, (_, i) => (
        <View
          key={i}
          style={{ width: 12, marginStart: 6, marginVertical: 8, backgroundColor: colors.ink }}
        />
      ))}
    </View>
  );
}

/**
 * The signature of the app: one bar from edge to edge that stands for the weight that came in. The empty end is what is
 * still on the block. One element for a screen reader.
 */
export function BlockBar({ test, height = 48 }: { test: Test; height?: number }) {
  const colors = useColors();
  const still = useReducedMotion();
  const { width } = useWindowDimensions();
  const [atFirst] = useState(() => new Set(test.lines.map((l) => l.id)));
  const { parts, post } = barOf(test);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={spokenBar(test)}
      style={{
        height,
        flexDirection: 'row',
        overflow: 'hidden',
        backgroundColor: colors.sheet,
        borderColor: colors.ink,
        borderTopWidth: 2,
        borderBottomWidth: 2,
      }}
    >
      {parts.map(({ id, kind, size }) => (
        <Part key={id} kind={kind} size={size} width={width} grows={!still && !atFirst.has(id)} />
      ))}
      {post === null ? null : <Beyond post={post} />}
    </View>
  );
}

/** The bar before anything came in: an outline that waits. */
export function EmptyBar() {
  const colors = useColors();
  return (
    <View
      style={{
        height: 48,
        borderColor: colors.ink,
        borderTopWidth: 2,
        borderBottomWidth: 2,
        backgroundColor: colors.sheet,
      }}
    />
  );
}
