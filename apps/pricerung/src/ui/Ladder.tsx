import { Pressable, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Rung } from '../domain/compare.ts';
import { priceChange } from '../domain/compare.ts';
import { ageDays, ageText } from '../domain/age.ts';
import { unitMoney, money, type Currency } from '../domain/money.ts';
import { describePack } from '../domain/pack.ts';
import { rungGap } from '../domain/ladder.ts';
import { EDGE, RADIUS, figure, useInk } from './theme.ts';

interface LadderProps {
  readonly rungs: readonly Rung[];
  readonly by: 'unit' | 'need';
  readonly currency: Currency;
  readonly unitLabel: string;
  readonly staleDays: number;
  readonly now: number;
  readonly onOpen: (quoteId: string) => void;
}

const percent = (x: number): string => `${(Math.abs(x) * 100).toFixed(Math.abs(x) < 0.1 ? 1 : 0)}%`;

/** Suppliers on a rail, cheapest first. The drop between two rungs is drawn in proportion to the price difference. */
export function Ladder({ rungs, by, currency, unitLabel, staleDays, now, onOpen }: LadderProps) {
  const p = useInk();
  const show = (v: number): string => (by === 'need' ? money(currency, v) : unitMoney(currency, v));
  const widest = rungs.at(-1)?.delta ?? 0;
  const low = rungs[0]?.value ?? 0;
  return (
    <View>
      {rungs.map((r, i) => {
        const { quote } = r;
        const old = ageDays(quote.at, now) >= staleDays;
        const change = priceChange(quote);
        const moved = change !== null && Math.abs(change) >= 0.005 ? change : null;
        const pct = r.best ? 0 : Math.round((r.delta / low) * 100);
        const difference = r.best ? null : `+${show(r.delta)}${pct > 0 ? ` (${pct}%)` : ''}`;
        const cases = by === 'need' && r.cases !== null ? `${r.cases} ${r.cases === 1 ? 'case' : 'cases'}` : null;
        const spoken = [
          `${i + 1}. ${quote.supplier}`, by === 'need' ? `${show(r.value)} for ${cases}` : `${show(r.value)} per ${unitLabel}`,
          r.best ? 'lowest' : `${show(r.delta)} more`, `case price ${money(currency, quote.priceMinor)}`, describePack(quote.pack), quote.yieldPct < 100 ? `${quote.yieldPct}% usable` : '',
          moved !== null ? `${moved > 0 ? 'up' : 'down'} ${percent(moved)}` : '', old ? ageText(quote.at, now) : '',
        ].filter(Boolean).join(', ');
        return (
          <View key={quote.id} style={{ flexDirection: 'row', paddingTop: i === 0 ? 0 : rungGap(r.delta - (rungs[i - 1]?.delta ?? 0), widest) }}>
            <View style={{ position: 'absolute', left: 10, top: i === 0 ? 34 : 0, bottom: i === rungs.length - 1 ? undefined : 0, height: i === rungs.length - 1 && i > 0 ? rungGap(r.delta - (rungs[i - 1]?.delta ?? 0), widest) + 34 : undefined, width: 4, backgroundColor: p.ink }} />
            <View style={{ width: 34, paddingTop: 32 }}><View style={{ marginLeft: 2, width: 32, height: 5, backgroundColor: r.best ? p.best : p.ink }} /></View>
            <Pressable onPress={() => onOpen(quote.id)} accessibilityRole="button" accessibilityLabel={spoken} accessibilityHint="Opens this price"
              style={({ pressed }) => ({ flex: 1, minHeight: 70, borderWidth: r.best ? 3 : EDGE, borderColor: r.best ? p.best : p.ink, borderRadius: RADIUS, backgroundColor: pressed ? p.press : r.best ? p.bestWash : p.label, paddingHorizontal: 13, paddingVertical: 10, gap: 5 })}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 12 }}>
                <Text style={{ color: p.ink, fontSize: 18, fontWeight: '800', flexShrink: 1 }}>{quote.supplier}</Text>
                <Text style={[{ color: r.best ? p.best : p.ink, fontSize: r.best ? 31 : 25 }, figure]}>{show(r.value)}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, rowGap: 3 }}>
                <Text style={{ color: p.muted, fontSize: 15, flexShrink: 1 }}>
                  {cases ? `${cases} of ` : ''}{describePack(quote.pack)}{by === 'unit' ? ` at ${money(currency, quote.priceMinor)}` : ''}{quote.yieldPct < 100 ? `, ${quote.yieldPct}% usable` : ''}
                </Text>
                {difference ? <Text style={{ color: p.ink, fontSize: 15, fontWeight: '700' }}>{difference}</Text>
                  : <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon name="done" size={15} color={p.best} /><Text style={{ color: p.best, fontSize: 15, fontWeight: '700' }}>Lowest</Text></View>}
              </View>
              {old || moved !== null ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {moved !== null ? <Flag icon={moved > 0 ? 'chevronUp' : 'chevronDown'} tone={moved > 0 ? p.high : p.best} text={`${moved > 0 ? 'Up' : 'Down'} ${percent(moved)}`} /> : null}
                  {old ? <Flag icon="clock" tone={p.high} text={ageText(quote.at, now)} /> : null}
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function Flag({ icon, tone, text }: { icon: 'chevronUp' | 'chevronDown' | 'clock'; tone: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
      <Icon name={icon} size={14} color={tone} weight="bold" />
      <Text style={{ color: tone, fontSize: 14, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}
