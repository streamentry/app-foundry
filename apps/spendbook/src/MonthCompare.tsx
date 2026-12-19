import { Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { compareText, type MonthCompare } from './compare';
import { type Currency } from './domain';
import { numeric, type Tone } from './theme';

/** One factual line comparing this month with the last. Muted on purpose: it is information, not a warning. */
export function MonthCompareLine({ t, cur, compare }: { t: Tone; cur: Currency; compare: MonthCompare | null }) {
  if (!compare) return null;
  const icon = compare.direction === 'more' ? 'chevronUp' : compare.direction === 'less' ? 'chevronDown' : 'ok';
  const label = compareText(compare, cur);
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={icon} size={18} color={t.muted} />
      <Text style={{ flexShrink: 1, color: t.muted, fontSize: 15, ...numeric }}>{label}</Text>
    </View>
  );
}
