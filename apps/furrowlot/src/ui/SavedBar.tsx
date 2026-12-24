import { View } from 'react-native';
import { act } from '../act.ts';
import { removePick } from '../domain/farm.ts';
import { lotCode, pickNet } from '../domain/lots.ts';
import { formatWeight } from '../domain/weight.ts';
import { markSaved, useFarm } from '../store.ts';
import { IconButton } from './kit.tsx';
import { CORNER, usePaint } from './theme.ts';
import { Glyph, Stamp, Text } from './type.tsx';

const FRESH_MS = 10 * 60_000;

/** The crate saved a moment ago, with its lot code to write on it and one tap to take it back. */
export function SavedBar() {
  const p = usePaint();
  const { farm, settings, justSaved } = useFarm();
  const pick = justSaved ? farm.picks.find((x) => x.id === justSaved) : undefined;
  const crop = pick ? farm.crops.find((c) => c.id === pick.cropId) : undefined;
  // Offered while the crate is still on the table, not for the rest of the day.
  if (!pick || !crop || Date.now() - pick.at > FRESH_MS) return null;
  const code = lotCode(crop.code, pick.day);
  const net = formatWeight(pickNet(pick), settings.weight);
  const undo = (): void => {
    if (act((f) => removePick(f, pick.id))) markSaved(null);
  };
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: p.leafWash,
        borderRadius: CORNER,
        paddingStart: 12,
        minHeight: 56,
      }}
    >
      <Glyph name="done" size={20} color={p.leaf} weight="semibold" />
      <View
        accessible
        accessibilityLabel={`Saved ${net} to lot ${code.split('').join(' ')}`}
        style={{ flex: 1, paddingVertical: 6 }}
      >
        <Text style={{ color: p.ink, fontSize: 14 }}>{`Saved ${net} · write on the crate`}</Text>
        <Stamp size={20} color={p.ink}>
          {code}
        </Stamp>
      </View>
      <IconButton icon="undo" label="Undo this crate" onPress={undo} />
    </View>
  );
}
