import { memo, useMemo } from 'react';
import { PixelRatio, View } from 'react-native';
import type { Block, Cell } from '../core/block.ts';
import { cellTiles, cornerOf } from '../core/drawing.ts';
import { layOut } from '../core/layout.ts';
import { areaText } from '../core/measure.ts';
import { problemOf, type Fabric, type Plan } from '../core/plan.ts';
import { Txt } from './kit.tsx';
import { fabricColors } from './palette.ts';
import { RADIUS, usePalette } from './theme.ts';

/** Fabric id to cloth color. */
export type Cloth = Readonly<Record<string, string>>;
export const clothOf = (fabrics: readonly Fabric[]): Cloth =>
  Object.fromEntries(fabrics.map((f) => [f.id, fabricColors[f.swatch].cloth]));

const snap = (n: number): number => PixelRatio.roundToNearestPixel(n);
/** The drawing keeps one direction in right-to-left layouts: a mirrored pinwheel turns the other way. */
const FIXED = { direction: 'ltr', overflow: 'hidden' } as const;

/** One unit. Triangles are the visible part of a square standing on its corner, so no drawing library is needed. */
function CellFace({ cell, side, cloth }: { cell: Cell; side: number; cloth: Cloth }) {
  const { base, tiles } = cellTiles(cell);
  return (
    <View
      style={{
        width: side,
        height: side,
        overflow: 'hidden',
        backgroundColor: cloth[base],
        transform: [{ rotate: `${cell.turn * 90}deg` }],
      }}
    >
      {tiles.map((t, i) => {
        const [x, y, w, h] = [t.x * side, t.y * side, t.w * side, t.h * side];
        const color = cloth[t.fabric];
        if (t.shape === 'rect')
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: w,
                height: h,
                backgroundColor: color,
              }}
            />
          );
        const across = t.shape === 'corner' ? w * Math.SQRT2 : w / Math.SQRT2;
        const center = t.shape === 'corner' ? 0 : w / 2;
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: w,
              height: h,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                position: 'absolute',
                left: center - across / 2,
                top: h - across / 2,
                width: across,
                height: across,
                backgroundColor: color,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

export const BlockFace = memo(function BlockFace({
  block,
  side,
  cloth,
}: {
  block: Block;
  side: number;
  cloth: Cloth;
}) {
  const edge = (i: number): number => snap((i * side) / block.per);
  return (
    <View style={{ width: side, height: side, ...FIXED }}>
      {block.cells.map((c, i) => {
        const [row, col] = [Math.floor(i / block.per), i % block.per];
        const size = Math.max(edge(col + 1) - edge(col), edge(row + 1) - edge(row));
        return (
          <View key={i} style={{ position: 'absolute', left: edge(col), top: edge(row) }}>
            <CellFace cell={c} side={size} cloth={cloth} />
          </View>
        );
      })}
    </View>
  );
});

/** The part of a quilt that is drawn, in the plan's own lengths. A corner ends where the next block would start. */
function drawnPart(plan: Plan) {
  const g = layOut(plan.size, plan.block.size, plan.sash.width, plan.border.width);
  const shown = cornerOf(plan.block, g.across, g.down);
  const step = plan.block.size + plan.sash.width;
  const whole = shown.across === g.across && shown.down === g.down;
  return {
    ...shown,
    grid: g,
    whole,
    width: shown.across === g.across ? g.width : plan.border.width + shown.across * step,
    height: shown.down === g.down ? g.height : plan.border.width + shown.down * step,
  };
}

/** The quilt to scale: border, sashing, then the blocks. */
const QuiltFace = memo(function QuiltFace({ plan, scale }: { plan: Plan; scale: number }) {
  const part = drawnPart(plan);
  const cloth = useMemo(() => clothOf(plan.fabrics), [plan.fabrics]);
  const { size } = plan.block;
  const start = (i: number): number =>
    snap((plan.border.width + i * (size + plan.sash.width)) * scale);
  const end = (i: number): number =>
    snap((plan.border.width + i * (size + plan.sash.width) + size) * scale);
  const inner = snap(plan.border.width * scale);
  return (
    <View
      style={{
        width: snap(part.width * scale),
        height: snap(part.height * scale),
        backgroundColor: cloth[plan.border.fabric],
        ...FIXED,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: inner,
          top: inner,
          width: snap(part.grid.innerWidth * scale),
          height: snap(part.grid.innerHeight * scale),
          backgroundColor: cloth[plan.sash.fabric],
        }}
      />
      {Array.from({ length: part.across * part.down }, (_, i) => {
        const [row, col] = [Math.floor(i / part.across), i % part.across];
        return (
          <View key={i} style={{ position: 'absolute', left: start(col), top: start(row) }}>
            <BlockFace block={plan.block} side={end(col) - start(col)} cloth={cloth} />
          </View>
        );
      })}
    </View>
  );
});

const PAD = 18;
/** Lines on the mat stand for a real distance: 10 in or 25 cm. */
const RULED = { in: { every: 160, text: '10 in' }, cm: { every: 250, text: '25 cm' } } as const;

/** The quilt lying on a ruled cutting mat. A block that does not split evenly is shown alone. */
export function QuiltMat({ plan, width, height }: { plan: Plan; width: number; height: number }) {
  const p = usePalette();
  const broken = problemOf(plan) !== null;
  const part = drawnPart(plan);
  const g = part.grid;
  const caption = 22;
  const roomW = width - 2 * PAD;
  const roomH = height - 2 * PAD - caption;
  const scale = Math.min(roomW / part.width, roomH / part.height);
  const gap = RULED[plan.system].every * scale;
  const drawn = { w: part.width * scale, h: part.height * scale };
  const origin = { x: (width - drawn.w) / 2, y: PAD + (roomH - drawn.h) / 2 };
  const lines = (from: number, length: number): readonly number[] => {
    const first = from - Math.floor(from / gap) * gap;
    return Array.from(
      { length: Math.max(0, Math.floor((length - first) / gap) + 1) },
      (_, i) => first + i * gap,
    );
  };
  const corner = part.whole ? '' : `. Top left corner, ${part.across} × ${part.down} blocks`;
  const label = broken
    ? 'One block of the quilt'
    : `Quilt drawing: ${g.across} by ${g.down} blocks, ${areaText(g.width, g.height, plan.system)}${corner}`;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ width, height, borderRadius: RADIUS, backgroundColor: p.mat, ...FIXED }}
    >
      {broken
        ? null
        : lines(origin.x, width).map((x) => (
            <View
              key={`x${x}`}
              style={{
                position: 'absolute',
                left: x,
                top: 0,
                bottom: 0,
                width: 1,
                backgroundColor: p.matLine,
              }}
            />
          ))}
      {broken
        ? null
        : lines(origin.y, height).map((y) => (
            <View
              key={`y${y}`}
              style={{
                position: 'absolute',
                top: y,
                left: 0,
                right: 0,
                height: 1,
                backgroundColor: p.matLine,
              }}
            />
          ))}
      {broken ? (
        <View style={{ position: 'absolute', left: (width - roomH) / 2, top: PAD }}>
          <BlockFace block={plan.block} side={roomH} cloth={clothOf(plan.fabrics)} />
        </View>
      ) : (
        <View style={{ position: 'absolute', left: origin.x, top: origin.y }}>
          <QuiltFace plan={plan} scale={scale} />
        </View>
      )}
      {broken ? null : (
        <Txt
          size={12}
          tone="onMat"
          maxFontSizeMultiplier={1.4}
          style={{ position: 'absolute', bottom: 5, left: 0, right: 0, textAlign: 'center' }}
        >{`One square is ${RULED[plan.system].text}${corner}`}</Txt>
      )}
    </View>
  );
}

/** Four blocks together, enough to see the pattern they make. */
export const Thumb = memo(function Thumb({
  plan,
  side,
}: {
  plan: Pick<Plan, 'block' | 'fabrics' | 'sash' | 'border'>;
  side: number;
}) {
  const cloth = useMemo(() => clothOf(plan.fabrics), [plan.fabrics]);
  const framed = plan.border.width > 0;
  const gap = plan.sash.width > 0 ? 3 : 0;
  const pad = framed ? 5 : 0;
  const block = snap((side - 2 * pad - gap) / 2);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        borderRadius: 6,
        padding: pad,
        backgroundColor: cloth[framed ? plan.border.fabric : plan.sash.fabric],
        ...FIXED,
      }}
    >
      <View style={{ gap, backgroundColor: cloth[plan.sash.fabric] }}>
        {[0, 1].map((row) => (
          <View key={row} style={{ flexDirection: 'row', gap }}>
            {[0, 1].map((col) => (
              <BlockFace key={col} block={plan.block} side={block} cloth={cloth} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
});
