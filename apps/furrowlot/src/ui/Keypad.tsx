import { Pressable, View } from 'react-native';
import { tick } from '../haptics.ts';
import { CORNER, usePaint } from './theme.ts';
import { Glyph, Stamp } from './type.tsx';

const ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'back'],
];

/**
 * The app's own number keys, for wet hands: twelve keys the width of the screen, no system keyboard to cover the
 * net weight. Hold the delete key to clear.
 */
export function Keypad({
  onKey,
  keyHeight = 60,
}: {
  onKey: (key: string) => void;
  keyHeight?: number;
}) {
  const p = usePaint();
  return (
    <View style={{ gap: 6, direction: 'ltr' }}>
      {ROWS.map((row) => (
        <View key={row[0]} style={{ flexDirection: 'row', gap: 6 }}>
          {row.map((key) => (
            <Pressable
              key={key}
              onPress={() => {
                tick();
                onKey(key);
              }}
              onLongPress={key === 'back' ? () => onKey('clear') : undefined}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? 'Delete' : key === '.' ? 'Decimal point' : key}
              accessibilityHint={key === 'back' ? 'Hold to clear' : undefined}
              style={({ pressed }) => ({
                flex: 1,
                height: keyHeight,
                borderRadius: CORNER,
                borderWidth: 1,
                borderColor: p.rule,
                backgroundColor: pressed ? p.press : p.sheet,
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              {key === 'back' ? (
                <Glyph name="erase" size={24} color={p.ink} />
              ) : (
                <Stamp size={26} color={p.ink}>
                  {key}
                </Stamp>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
