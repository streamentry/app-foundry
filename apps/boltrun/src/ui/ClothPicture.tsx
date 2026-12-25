import { memo, useMemo } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { Icon } from '@foundry/icons';
import type { GoodEstimate, Job, NumberedSpot, Piece } from '../core/job.ts';
import type { Cloth } from '../core/layout.ts';
import { linesOf, motifsOf } from '../core/rollview.ts';
import { ChalkMark } from './ChalkMark.tsx';
import { useColors, TAPE_FACE } from './looks.ts';
import { ROLL } from '../words.ts';

type Box = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
export type PictureProps = {
  readonly cloth: Cloth;
  /** How much of the roll is drawn, in grains. */
  readonly length: number;
  /** Points on the screen per grain. */
  readonly scale: number;
  /** On its side: the cut end at the left, as in lists. */
  readonly lying?: boolean;
  readonly estimate?: GoodEstimate;
  readonly pieces?: ReadonlyMap<string, Piece>;
  readonly picked?: number | null;
  readonly onPick?: (spot: NumberedSpot) => void;
  readonly describe?: (spot: NumberedSpot) => string;
};

/**
 * The cloth with everything that lies on it, to scale. Its left edge is the left edge of the cloth in every language, so
 * it is not mirrored. Without `onPick` it is a picture and hidden from screen readers; whoever shows it says it in words.
 */
export const ClothPicture = memo(function ClothPicture(props: PictureProps) {
  const { cloth, length, scale, lying = false, estimate, pieces, picked, onPick, describe } = props;
  const colors = useColors();
  const place = ({ x, y, w, h }: Box): ViewStyle => {
    const [left, top, width, height] = lying ? [y, x, h, w] : [x, y, w, h];
    return {
      position: 'absolute',
      left: left * scale,
      top: top * scale,
      width: width * scale,
      height: height * scale,
    };
  };
  const lines = useMemo(() => linesOf(cloth, length) ?? [], [cloth, length]);
  const motifs = useMemo(
    () => (lying ? [] : (motifsOf(cloth, length) ?? [])),
    [cloth, length, lying],
  );
  const patterned = cloth.repeatV > 0 || cloth.repeatH > 0;
  return (
    <View
      accessibilityElementsHidden={!onPick}
      importantForAccessibility={onPick ? 'auto' : 'no-hide-descendants'}
      style={{
        direction: 'ltr',
        width: (lying ? length : cloth.width) * scale,
        height: (lying ? cloth.width : length) * scale,
        backgroundColor: colors.cloth,
        overflow: 'hidden',
      }}
    >
      {lines.map((l) => (
        <View
          key={`${l.x} ${l.y}`}
          style={[
            place({ x: l.x, y: l.y, w: l.w, h: 0 }),
            lying ? { width: 1 } : { height: 1 },
            { backgroundColor: lying ? colors.line : colors.chalk },
          ]}
        />
      ))}
      {motifs.map((m) => (
        <Ring
          key={`${m.x} ${m.y}`}
          left={m.x * scale}
          top={m.y * scale}
          color={colors.chalk}
          size={9}
        />
      ))}
      {estimate?.welt.patches.map((p) => (
        <View
          key={`${p.x} ${p.y}`}
          style={[
            place(p),
            {
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: colors.ink,
              backgroundColor: `${colors.tape}66`,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          {!lying && Math.min(p.w * 0.4, p.h) * scale > 15 ? (
            <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, color: colors.ink }}>
              {ROLL.welt}
            </Text>
          ) : null}
        </View>
      ))}
      {estimate?.spots.map((spot) => {
        const piece = pieces?.get(spot.cutId);
        const chosen = picked === spot.number;
        const part = piece?.part ?? 'other';
        const look: ViewStyle = {
          ...place(spot),
          borderWidth: chosen ? 3 : 1,
          borderColor: colors.ink,
          backgroundColor: colors.parts[part],
        };
        const inside = lying ? null : (
          <Chalked
            spot={spot}
            piece={piece}
            scale={scale}
            ring={patterned && spot.hold === 'centre'}
            turned={spot.turned !== (estimate.run === 'railroad')}
          />
        );
        if (!onPick) return <View key={spot.number} style={look} children={inside} />;
        return (
          <Pressable
            key={spot.number}
            accessibilityRole="button"
            accessibilityLabel={describe?.(spot)}
            accessibilityState={{ selected: chosen }}
            onPress={() => onPick(spot)}
            style={look}
          >
            {inside}
          </Pressable>
        );
      })}
    </View>
  );
});

function Ring({
  left,
  top,
  color,
  size,
}: {
  left: number;
  top: number;
  color: string;
  size: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: left - size / 2,
        top: top - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.2,
        borderColor: color,
      }}
    />
  );
}

/** Number, mark and name, as far as there is room for them. */
function Chalked({
  spot,
  piece,
  scale,
  ring,
  turned,
}: {
  readonly spot: NumberedSpot;
  readonly piece: Piece | undefined;
  readonly scale: number;
  readonly ring: boolean;
  /** Lies otherwise than the rest: an arrow points to its top. */
  readonly turned: boolean;
}) {
  const colors = useColors();
  const [width, height] = [spot.w * scale, spot.h * scale];
  const roomy = width > 62 && height > 46;
  const number = width > 17 && height > 15;
  return (
    <>
      {ring ? (
        <Ring left={width / 2 - 1} top={height / 2 - 1} color={colors.ink} size={14} />
      ) : null}
      {number ? (
        <View
          pointerEvents="none"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: roomy ? 4 : 1 }}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={{ fontFamily: TAPE_FACE, fontSize: roomy ? 14 : 11, color: colors.ink }}
          >
            {spot.number}
          </Text>
          {turned ? (
            <View style={{ transform: [{ rotate: spot.turned ? '-90deg' : '0deg' }] }}>
              <Icon name="directionUp" size={12} color={colors.ink} />
            </View>
          ) : null}
          {width > 36 ? (
            <ChalkMark part={piece?.part ?? 'other'} size={10} color={colors.ink} />
          ) : null}
        </View>
      ) : null}
      {roomy ? (
        <Text
          numberOfLines={2}
          maxFontSizeMultiplier={1.3}
          style={{ paddingHorizontal: 4, fontSize: 11, color: colors.ink }}
        >
          {piece?.name}
        </Text>
      ) : null}
    </>
  );
}

/** The roll of a job on its side, as wide as there is room: its picture in a list. */
export function LyingRoll({
  job,
  estimate,
  pieces,
  width,
  most = 86,
}: {
  readonly job: Job;
  readonly estimate: GoodEstimate;
  readonly pieces: ReadonlyMap<string, Piece>;
  readonly width: number;
  readonly most?: number;
}) {
  const length = Math.max(estimate.order, estimate.end + estimate.welt.extra);
  if (length === 0 || width <= 0) return null;
  const scale = Math.min(width / length, most / job.fabric.width);
  return (
    <ClothPicture
      lying
      cloth={job.fabric}
      length={length}
      scale={scale}
      estimate={estimate}
      pieces={pieces}
    />
  );
}
