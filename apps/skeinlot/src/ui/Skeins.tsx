import { View } from 'react-native';
import { drawLot } from '../domain/strip.ts';
import type { Shade, Tenths } from '../domain/types.ts';
import { skeins as inWords, SPOKEN } from '../strings.ts';
import { useInk } from './look.ts';
import { UNDYED, WOOL } from './palette.ts';
import { Words } from './Words.tsx';

export const woolOf = (shade: Shade | null): string => (shade === null ? UNDYED : WOOL[shade]);

/** The dab of dye at the start of a band. */
export function Dab({ shade, size = 30 }: { shade: Shade | null; size?: number }) {
  const ink = useInk();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: ink.ink,
        backgroundColor: woolOf(shade),
      }}
    />
  );
}

/** Two stitches a skein, as wide as the held part of it. */
function Stitch({ part }: { part: number }) {
  const ink = useInk();
  const dash = { flex: 1, height: 3, borderRadius: 2, backgroundColor: ink.madder } as const;
  return (
    <View style={{ height: 3, marginTop: 4, flexDirection: 'row' }}>
      {part > 0 ? (
        <View style={{ width: `${part * 100}%`, flexDirection: 'row', gap: part >= 0.5 ? 3 : 0 }}>
          <View style={dash} />
          {part >= 0.5 ? <View style={dash} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** A lot drawn skein by skein; held skeins have a running stitch under them. The signature of the app. */
export function SkeinStrip({
  onHand,
  held,
  shade,
  most = 10,
  tall = false,
}: {
  onHand: Tenths;
  held: Tenths;
  shade: Shade | null;
  most?: number;
  tall?: boolean;
}) {
  const ink = useInk();
  const { skeins, more } = drawLot(onHand, held, most);
  const height = tall ? 26 : 16;
  const width = tall ? 38 : 26;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={SPOKEN.strip(onHand, held)}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, flexShrink: 1 }}
    >
      {skeins.length === 0 ? (
        <View
          style={{
            width,
            height,
            borderRadius: height / 2,
            borderWidth: 1.25,
            borderColor: ink.soft,
            opacity: 0.6,
          }}
        />
      ) : null}
      {skeins.map((s, i) => (
        <View key={i} style={{ flexBasis: (width * s.size) / 10, flexShrink: 1, minWidth: 5 }}>
          <View
            style={{
              height,
              borderRadius: height / 2,
              borderWidth: 1.25,
              borderColor: ink.ink,
              backgroundColor: woolOf(shade),
            }}
          />
          <Stitch part={s.held / s.size} />
        </View>
      ))}
      {more > 0 ? (
        <Words set="small" tone="soft">
          {`+ ${inWords(more)}`}
        </Words>
      ) : null}
    </View>
  );
}

/** Five skeins still to come: the picture of every empty state. */
export function SkeinsToCome() {
  const ink = useInk();
  return (
    <View
      style={{ flexDirection: 'row', gap: 6 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={{
            width: 40,
            height: 28,
            borderRadius: 14,
            borderWidth: 2,
            borderColor: ink.soft,
            borderStyle: 'dashed',
            opacity: 1 - i * 0.16,
          }}
        />
      ))}
    </View>
  );
}
