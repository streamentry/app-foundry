import { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { LIMITS } from '../src/core/check.ts';
import { INCH } from '../src/core/grain.ts';
import type { Piece } from '../src/core/job.ts';
import { lay, type Cloth } from '../src/core/layout.ts';
import { PRESET_KEYS, presetPieces, type PresetKey } from '../src/core/presets.ts';
import { beginJob } from '../src/shop/acts.ts';
import { useColors, useSides } from '../src/ui/looks.ts';
import { ChalkButton, WordField } from '../src/ui/Controls.tsx';
import { Print } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { DO, NEW, PRESET } from '../src/words.ts';

const PLAIN: Cloth = {
  width: 54 * INCH,
  repeatV: 0,
  repeatH: 0,
  motifX: null,
  halfDrop: false,
  oneWay: false,
  mayRailroad: false,
};
const PATTERNS = PRESET_KEYS.map((key) => {
  let n = 0;
  const pieces = presetPieces(key, 'inch', () => `${(n += 1)}`);
  return { key, pieces, count: pieces.reduce((sum, p) => sum + p.qty, 0) };
});

export default function NewJob() {
  const track = useTrack();
  const [name, setName] = useState('');
  const { paddingHorizontal } = useSides();
  const { width } = useWindowDimensions();
  const column = (width - 2 * paddingHorizontal - 12) / 2;
  const once = useOnce();
  const begin = (preset: PresetKey | null): void =>
    once(() => {
      const id = beginJob(name.trim() || (preset ? PRESET[preset] : NEW.title), preset);
      if (!id) return false;
      track('feature_used', { feature: preset ? 'job_from_preset' : 'job_empty' });
      router.replace({ pathname: '/job', params: { id } });
      return true;
    });
  return (
    <Sheet>
      <Block>
        <WordField
          label={NEW.name}
          icon="tag"
          placeholder={NEW.hint}
          value={name}
          onChangeText={setName}
          maxLength={LIMITS.name}
          returnKeyType="done"
        />
      </Block>
      <Block last>
        <Print as="section" accessibilityRole="header">
          {NEW.start}
        </Print>
        <Notice icon="ruler">{NEW.typical}</Notice>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {PATTERNS.map(({ key, pieces, count }) => (
            <Pattern
              key={key}
              name={PRESET[key]}
              pieces={pieces}
              count={NEW.pieces(count)}
              width={column}
              onPress={() => begin(key)}
            />
          ))}
        </View>
        <ChalkButton label={DO.emptyTable} icon="add" onPress={() => begin(null)} />
      </Block>
    </Sheet>
  );
}

/** A kind of furniture, drawn as what it is made of. */
function Pattern({
  name,
  pieces,
  count,
  width,
  onPress,
}: {
  readonly name: string;
  readonly pieces: readonly Piece[];
  readonly count: string;
  readonly width: number;
  readonly onPress: () => void;
}) {
  const colors = useColors();
  const laid = useMemo(() => lay(PLAIN, pieces, 'up'), [pieces]);
  const scale = laid.ok ? Math.min((width - 22) / Math.max(1, laid.length), 46 / PLAIN.width) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count}`}
      onPress={onPress}
      style={({ pressed }) => ({
        width,
        gap: 6,
        padding: 10,
        borderRadius: 2,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.line : colors.cloth,
      })}
    >
      <View style={{ height: 46, justifyContent: 'center', direction: 'ltr' }}>
        {laid.ok
          ? laid.spots.map((s) => (
              <View
                key={`${s.cutId} ${s.copy}`}
                style={{
                  position: 'absolute',
                  left: s.y * scale,
                  top: s.x * scale,
                  width: s.h * scale,
                  height: s.w * scale,
                  borderWidth: 0.7,
                  borderColor: colors.ink,
                  backgroundColor:
                    colors.parts[pieces.find((p) => p.id === s.cutId)?.part ?? 'other'],
                }}
              />
            ))
          : null}
      </View>
      <Print as="name">{name}</Print>
      <Print as="fine" tone="chalk">
        {count}
      </Print>
    </Pressable>
  );
}
