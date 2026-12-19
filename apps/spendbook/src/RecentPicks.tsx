import { Pressable, ScrollView, Text } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatMoney, type Currency } from './domain';
import { CATEGORY_ICON } from './format';
import { hapticSelection } from './haptics';
import { pickLabel, type Pick } from './recent';
import { numeric, type Tone } from './theme';

/** A horizontal row of one-tap repeats for recent expenses. Renders nothing when there are none. */
export function RecentPicks({ t, cur, picks, onPick }: { t: Tone; cur: Currency; picks: readonly Pick[]; onPick: (p: Pick) => void }) {
  if (picks.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {picks.map((p) => {
        const label = pickLabel(p);
        const amount = formatMoney(p.minor, cur);
        return (
          <Pressable
            key={`${p.category}|${p.note}|${p.minor}`}
            onPress={() => { hapticSelection(); onPick(p); }}
            accessibilityRole="button"
            accessibilityLabel={`Repeat ${label}, ${amount}`}
            style={({ pressed }) => ({
              minHeight: 44, borderRadius: 22, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8,
              borderWidth: 1, borderColor: t.line, backgroundColor: pressed ? t.okTint : t.card,
            })}
          >
            <Icon name={CATEGORY_ICON[p.category]} size={18} color={t.accent} />
            <Text numberOfLines={1} style={{ maxWidth: 140, color: t.ink, fontSize: 15, fontWeight: '600' }}>{label}</Text>
            <Text style={{ color: t.muted, fontSize: 15, ...numeric }}>{amount}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
