import { View } from 'react-native';
import { dateText, shortDate } from '../domain/dates.ts';
import type { Sample } from '../domain/demand.ts';
import { roughly } from '../domain/amount.ts';
import type { Unit } from '../domain/types.ts';
import { useInk } from './theme.ts';
import { Glyph, Text } from './type.tsx';

const TALL = 84;
/** What the last services asked for per 100 customers, oldest first. A service that ran out is marked, not only colored. */
export function DemandBars({ samples, unit, today }: { samples: readonly Sample[]; unit: Unit; today: string }) {
  const p = useInk();
  const shown = samples.slice(0, 6).reverse();
  const most = Math.max(...shown.map((s) => s.rate), 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {shown.map((s, i) => (
        <View key={`${s.date}-${i}`} accessible accessibilityLabel={`${dateText(s.date, today)}, ${s.pitchName}: ${roughly(s.rate, unit)} per 100 customers${s.soldOut ? ', estimated because it ran out' : ''}`} style={{ flex: 1, maxWidth: 72, alignItems: 'center', gap: 4 }}>
          {s.soldOut ? <Glyph name="empty" size={14} color={p.out} weight="bold" /> : null}
          <View style={{ width: '100%', height: Math.max(4, (s.rate / most) * TALL), borderRadius: 6, backgroundColor: s.soldOut ? p.outWash : p.steel, borderWidth: s.soldOut ? 2 : 0, borderColor: p.out }} />
          <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ color: p.muted, fontSize: 12, fontWeight: '600' }}>{shortDate(s.date)}</Text>
        </View>
      ))}
    </View>
  );
}
