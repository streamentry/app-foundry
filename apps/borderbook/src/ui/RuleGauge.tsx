import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { leftText, type RuleSummary } from '../domain/index.ts';
import { Gauge } from './Gauge';
import { Perforation } from './Perforation';
import { dateText, stateLabel, windowKind } from './format';
import { RADIUS, RULE_ICON, ruleColor, serif, space, tabular, useBorderTheme } from './theme';

interface Props { readonly summary: RuleSummary; readonly onPress: () => void }

/** One rule: a stamp-like arc of days used, the rule's name in serif, used of limit, days left and a status word with a symbol. */
export const RuleGauge = memo(function RuleGauge({ summary, onPress }: Props) {
  const { p } = useBorderTheme();
  const { rule, used, left, state, window } = summary;
  const color = ruleColor(p, state);
  const over = left < 0;
  const description = `${rule.name}: used ${used} of ${rule.limitDays} days, ${leftText(left)}. ${stateLabel(state)}. Window ${dateText(window.start)} to ${dateText(window.end)}.`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={description}
      accessibilityHint="Opens this rule to edit it"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <Perforation />
      <View style={styles.row}>
        <Gauge progress={used / rule.limitDays} color={color} big={String(Math.abs(left))} caption={over ? 'over by' : 'days left'} />
        <View style={styles.text}>
          <Text style={[serif, styles.name, { color: p.ink }]} numberOfLines={2}>{rule.name}</Text>
          <Text style={[tabular, styles.used, { color: p.ink }]}>{`used ${used} of ${rule.limitDays}`}</Text>
          <View style={styles.status}>
            <Icon name={RULE_ICON[state]} size={18} color={color} weight="semibold" />
            <Text style={[styles.statusText, { color }]}>{`${stateLabel(state)} · ${leftText(left)}`}</Text>
          </View>
          <Text style={[styles.meta, { color: p.muted }]}>{`${windowKind(rule)} · you set this`}</Text>
          <Text style={[styles.meta, { color: p.muted }]} numberOfLines={1}>{rule.places.join(' ')}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.panel, paddingHorizontal: space.l, paddingBottom: space.m, paddingTop: space.xs, marginBottom: space.m, minHeight: 56 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m },
  text: { flex: 1, minWidth: 140, gap: 2 },
  name: { fontSize: 20, lineHeight: 25, fontWeight: '700' },
  used: { fontSize: 16, fontWeight: '600' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 2 },
  statusText: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  meta: { fontSize: 13, lineHeight: 18 },
});
