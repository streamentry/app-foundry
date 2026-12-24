import { View } from 'react-native';
import { showDay, type DateOrder, type Day } from '../domain/dates.ts';
import type { Ahead } from '../domain/walk.ts';
import { usePaint } from './theme.ts';
import { Figure, Word } from './type.tsx';

const HEIGHT = 96;

/**
 * The shelf seen ahead: one bar per week for the units whose date falls in it, standing on the shelf rail.
 * What is already past its date stands apart on the left, in pull red.
 */
export function WeekBars({ ahead, order, today }: { ahead: Ahead; order: DateOrder; today: Day }) {
  const p = usePaint();
  const most = Math.max(1, ahead.overdue.units, ...ahead.weeks.map((w) => w.units));
  const bar = (key: string, units: number, color: string, foot: string) => (
    <View key={key} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <View
        style={{
          height: HEIGHT,
          justifyContent: 'flex-end',
          alignItems: 'center',
          alignSelf: 'stretch',
        }}
      >
        <Figure size={15} color={units > 0 ? p.ink : p.faded} maxFontSizeMultiplier={1.3}>
          {units}
        </Figure>
        <View
          style={{
            alignSelf: 'stretch',
            marginHorizontal: 4,
            height: units > 0 ? Math.max(4, Math.round((units / most) * (HEIGHT - 24))) : 0,
            backgroundColor: color,
            borderTopLeftRadius: 3,
            borderTopRightRadius: 3,
          }}
        />
      </View>
      <View style={{ alignSelf: 'stretch', height: 3, backgroundColor: p.rail }} />
      <Word size={12} color={p.faded} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {foot}
      </Word>
    </View>
  );
  const spoken = [
    ahead.overdue.units > 0 ? `${ahead.overdue.units} units past their date` : '',
    ...ahead.weeks.map(
      (w, i) => `${w.units} in the week from ${i === 0 ? 'today' : showDay(w.from, order, today)}`,
    ),
    ahead.later > 0 ? `${ahead.later} later` : '',
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Units by week. ${spoken}.`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {bar('over', ahead.overdue.units, p.pull, 'Over')}
        <View
          style={{ width: 1, alignSelf: 'stretch', backgroundColor: p.rule, marginHorizontal: 4 }}
        />
        {ahead.weeks.map((w, i) =>
          bar(
            w.from,
            w.units,
            i === 0 ? p.mark : p.blue,
            i === 0 ? 'Now' : showShort(w.from, order),
          ),
        )}
      </View>
    </View>
  );
}

/** "31/12" or "12/31": the first day of a week under its bar. */
const showShort = (day: Day, order: DateOrder): string => {
  const d = String(Number(day.slice(8, 10)));
  const m = String(Number(day.slice(5, 7)));
  return order === 'DMY' ? `${d}/${m}` : `${m}/${d}`;
};
