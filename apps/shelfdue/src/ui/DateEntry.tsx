import { Pressable, View } from 'react-native';
import {
  daysBetween,
  readDigits,
  showDay,
  weekdayName,
  type DateOrder,
  type Day,
} from '../domain/dates.ts';
import { daysWord } from '../domain/walk.ts';
import { tick } from '../haptics.ts';
import { CORNER, usePaint } from './theme.ts';
import { Figure, Glyph, Text, Word } from './type.tsx';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
export const MAX_DIGITS = 8;

/** The typed digits split as printed on a pack: 28 / 12, then the year if one was typed. */
function shown(digits: string): string {
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter((s) => s !== '');
  return parts.join(' / ');
}

/**
 * The date on the pack, typed as digits on keys large enough for a cold hand. Four digits are enough: the year is
 * worked out and the full date is read back with its weekday before anything is saved.
 */
export function DateEntry({
  digits,
  onChange,
  order,
  today,
}: {
  digits: string;
  onChange: (digits: string) => void;
  order: DateOrder;
  today: Day;
}) {
  const p = usePaint();
  const read = readDigits(digits, order, today);
  const day = 'day' in read ? read.day : null;
  const wrong = 'problem' in read && read.problem === 'wrong';
  const left = day ? daysBetween(today, day) : 0;
  const pattern = order === 'DMY' ? 'Day, then month' : 'Month, then day';
  const press = (k: string): void => {
    if (digits.length >= MAX_DIGITS) return;
    tick();
    onChange(digits + k);
  };
  const key = (k: string) => (
    <Pressable
      key={k}
      onPress={() => press(k)}
      accessibilityRole="button"
      accessibilityLabel={k}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 56,
        borderRadius: CORNER,
        backgroundColor: pressed ? p.press : p.label,
        borderWidth: 1,
        borderColor: p.rule,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Figure size={26} color={p.ink}>
        {k}
      </Figure>
    </Pressable>
  );
  const rows = [KEYS.slice(0, 3), KEYS.slice(3, 6), KEYS.slice(6, 9)];
  return (
    <View style={{ gap: 10 }}>
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={
          day
            ? `${weekdayName(day)} ${showDay(day, order, today)}, ${daysWord(left)}`
            : wrong
              ? 'Not a date'
              : digits === ''
                ? `Date on the pack. ${pattern}.`
                : `${digits.split('').join(' ')}, keep typing`
        }
        style={{
          backgroundColor: p.label,
          borderRadius: CORNER,
          borderWidth: 2,
          borderColor: wrong ? p.pull : day ? p.ink : p.rule,
          paddingHorizontal: 14,
          paddingVertical: 10,
          minHeight: 84,
          justifyContent: 'center',
        }}
      >
        {digits === '' ? (
          <Figure size={34} color={p.faded}>
            {order === 'DMY' ? 'DD / MM' : 'MM / DD'}
          </Figure>
        ) : (
          <Figure size={34} color={wrong ? p.pull : p.ink}>
            {shown(digits)}
          </Figure>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 22 }}>
          {day ? (
            <>
              <Glyph name="calendar" size={15} color={left < 0 ? p.pull : p.blue} />
              <Word size={16} color={left < 0 ? p.pull : p.blue}>
                {`${weekdayName(day)} ${showDay(day, order, addYearAlways(today))} · ${daysWord(left)}`}
              </Word>
            </>
          ) : wrong ? (
            <>
              <Glyph name="warning" size={15} color={p.pull} />
              <Word size={16} color={p.pull}>
                Not a date
              </Word>
            </>
          ) : (
            <Text style={{ color: p.faded, fontSize: 14 }}>
              {digits === ''
                ? `${pattern}. For next year's autumn or later, add the year.`
                : 'Keep typing'}
            </Text>
          )}
        </View>
      </View>
      {rows.map((row) => (
        <View key={row[0]} style={{ flexDirection: 'row', gap: 8 }}>
          {row.map(key)}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable
          onPress={() => {
            if (digits !== '') tick();
            onChange('');
          }}
          accessibilityRole="button"
          accessibilityLabel="Clear the date"
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 56,
            borderRadius: CORNER,
            backgroundColor: pressed ? p.press : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Glyph name="close" size={22} color={p.faded} />
        </Pressable>
        {key('0')}
        <Pressable
          onPress={() => {
            if (digits !== '') tick();
            onChange(digits.slice(0, -1));
          }}
          accessibilityRole="button"
          accessibilityLabel="Delete the last digit"
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 56,
            borderRadius: CORNER,
            backgroundColor: pressed ? p.press : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Glyph name="erase" size={24} color={p.ink} />
        </Pressable>
      </View>
    </View>
  );
}

/** A day in a year that no stock is dated in, so the read-back always spells out the year. */
const addYearAlways = (today: Day): Day => `0000${today.slice(4)}`;
