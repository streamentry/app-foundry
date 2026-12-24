import { Pressable, View } from 'react-native';
import { showDay, type DateOrder, type Day } from '../domain/dates.ts';
import { daysWord, type Line as BatchLine } from '../domain/walk.ts';
import { DateBlock, Label, StateChip, Sticker, toneOf } from './kit.tsx';
import { usePaint } from './theme.ts';
import { Glyph, Text } from './type.tsx';

const unitsLeft = (n: number): string => (n === 1 ? '1 left' : `${n} left`);

/**
 * One batch as a shelf label: the date in big print on the left, the product and count in the middle, and on the
 * right the sticker it should get, or already has.
 */
export function BatchRow({
  line,
  today,
  order,
  suggest,
  showSection,
  onPress,
}: {
  line: BatchLine;
  today: Day;
  order: DateOrder;
  /** The per cent to offer for a step that is due; shown as a faint sticker until it is applied. */
  suggest?: number;
  showSection?: boolean;
  onPress: () => void;
}) {
  const p = usePaint();
  // On the walk the chip says what to do; on the shelf it says where the date stands.
  const state = line.need;
  const tone = toneOf(p, state);
  const offered =
    line.need === 'first' || line.need === 'final' ? Math.max(suggest ?? 0, line.pct) : 0;
  const chipWord =
    line.need === 'fine' && line.stage !== 'fine' && line.stage !== 'pull'
      ? line.pct > 0
        ? 'Marked down'
        : 'Price kept'
      : undefined;
  const spoken = [
    line.product.name,
    showDay(line.batch.date, order, today),
    daysWord(line.daysLeft),
    unitsLeft(line.left),
    line.pct > 0 ? `${line.pct} per cent off` : '',
    chipWord ?? toneOf(p, state).word,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Label band={tone.color} style={{ paddingVertical: 10, paddingLeft: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <DateBlock
            day={line.batch.date}
            color={tone.color}
            year={line.batch.date.slice(0, 4) !== today.slice(0, 4)}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }} numberOfLines={2}>
              {line.product.name}
            </Text>
            <Text style={{ color: p.faded, fontSize: 14 }} numberOfLines={1}>
              {[unitsLeft(line.left), daysWord(line.daysLeft), showSection ? line.section.name : '']
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <StateChip need={state} word={chipWord} />
          </View>
          {line.need === 'pull' ? (
            <Glyph name="refuse" size={28} color={p.pull} />
          ) : offered > 0 ? (
            <Sticker pct={offered} suggested={line.pct < offered} />
          ) : line.pct > 0 ? (
            <Sticker pct={line.pct} />
          ) : (
            <Glyph name="chevronRight" size={16} color={p.faded} />
          )}
        </View>
      </Label>
    </Pressable>
  );
}
