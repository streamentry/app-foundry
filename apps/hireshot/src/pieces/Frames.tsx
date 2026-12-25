import { useState } from 'react';
import { Image, View, type DimensionValue } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Shot, Side, View as HireView } from '../core/hire.ts';
import { saySkip } from '../core/report.ts';
import { sayStamp } from '../core/time.ts';
import { sourceOf } from '../shelf/source.ts';
import { GUTTER, useBigText, useTint } from './look.ts';
import { Say } from './Say.tsx';
import { FINDER } from './tint.ts';

/** One picture, uncropped. A file that is gone says so instead of showing nothing. */
export function Picture({
  shot,
  height,
  crop = false,
  onBlack = false,
}: {
  shot: Shot;
  height: DimensionValue;
  crop?: boolean;
  onBlack?: boolean;
}) {
  const { dim: usual } = useTint();
  const dim = onBlack ? FINDER.dim : usual;
  const [failed, setFailed] = useState<string | null>(null);
  const source = sourceOf(shot.file);
  if (source === null || failed === shot.file)
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 4 }}>
        <Icon name="photo" size={20} color={dim} />
        {crop ? null : (
          <Say kind="small" style={{ color: dim, textAlign: 'center' }}>
            Picture not on this phone
          </Say>
        )}
      </View>
    );
  return (
    <Image
      source={source}
      resizeMode={crop ? 'cover' : 'contain'}
      resizeMethod="resize"
      fadeDuration={0}
      onError={() => setFailed(shot.file)}
      style={{ width: '100%', height }}
    />
  );
}

/** The empty place of a picture that is still to be taken. */
export function Gap({ height, note }: { height: DimensionValue; note?: string }) {
  const tint = useTint();
  return (
    <View
      style={{
        height,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 6,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: tint.edge,
      }}
    >
      {note === undefined ? null : (
        <Say kind="small" tone="dim" style={{ textAlign: 'center' }}>
          {note}
        </Say>
      )}
    </View>
  );
}

/** The word, the arrow and the color of a side always come together. */
export function SideMark({ side, words }: { side: Side; words?: string }) {
  const tint = useTint();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon
        name={side === 'out' ? 'outbound' : 'inbound'}
        size={14}
        color={tint[side]}
        weight="bold"
      />
      <Say kind="small" tone={side} style={{ fontWeight: '700', flexShrink: 1 }}>
        {side === 'out' ? 'Out' : 'Back'}
        {words === undefined ? '' : `  ${words}`}
      </Say>
    </View>
  );
}

const reading = (words: string): string => (words === '' ? '' : `, reading ${words}`);
export function sayPair({ name, out, back, skip, damage, changed, ...v }: HireView): string {
  const parts = [
    name,
    out === null ? 'Out not taken' : `Out ${sayStamp(out.at)}${reading(v.outReading)}`,
    back !== null
      ? `Back ${sayStamp(back.at)}${reading(v.backReading)}`
      : skip !== null
        ? `Back skipped, ${saySkip(skip)}`
        : 'Back not taken',
    ...(damage === null ? [] : [`Damaged before${damage === '' ? '' : `, ${damage}`}`]),
    ...(changed === null ? [] : [`Changed${changed === '' ? '' : `, ${changed}`}`]),
  ];
  return `${parts.join('. ')}.`;
}

/** The pair: out on the leading side, back on the trailing side, joined by a thin gutter. */
export function PairFrames({ view, height }: { view: HireView; height: number }) {
  const tint = useTint();
  // With very large text the captions need the whole width, so the two frames stand one under the other.
  const stacked = useBigText();
  const { out, back, skip } = view;
  const half = (side: Side, shot: Shot | null, note: string, said: string) => (
    <View style={{ flexGrow: 1, flexBasis: stacked ? 'auto' : 0, gap: 4 }}>
      <View style={{ borderBottomWidth: 4, borderColor: tint[side], backgroundColor: tint.sheet }}>
        {shot === null ? (
          <Gap height={height} note={note} />
        ) : (
          <Picture shot={shot} height={height} />
        )}
      </View>
      <View style={{ paddingHorizontal: 8, gap: 2 }}>
        <SideMark side={side} />
        <Say kind="small" tone="dim">
          {shot === null ? note : sayStamp(shot.at)}
        </Say>
        {said === '' ? null : (
          <Say kind="strong" count>
            {said}
          </Say>
        )}
      </View>
    </View>
  );
  const missing = skip === null ? 'Not taken yet' : saySkip(skip);
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? 16 : GUTTER }}>
      {half('out', out, 'Not taken yet', view.outReading)}
      {half('back', back, missing, view.backReading)}
    </View>
  );
}
