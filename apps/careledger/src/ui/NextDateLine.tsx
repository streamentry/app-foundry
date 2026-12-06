import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Bill, NearestDate } from '../domain/index.ts';
import { DeadlineChip } from './status';
import { RADIUS, space, useLedgerTheme } from './theme';

/** One glance: the nearest date the user set on any open bill, and which bill it belongs to. */
export function NextDateLine({ nearest, bill }: { nearest: NearestDate; bill: Bill }) {
  const { p } = useLedgerTheme();
  const what = nearest.kind === 'appeal' ? 'Appeal by' : 'Due';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Next date: ${what} ${nearest.date}, ${nearest.info.label}, ${bill.provider}`}
      accessibilityHint="Opens that bill"
      onPress={() => router.push(`/bill/${bill.id}`)}
      style={({ pressed }) => [styles.line, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <Icon name="calendar" size={22} color={p.accent} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: p.ink }]} numberOfLines={1}>{`${what} ${nearest.date}`}</Text>
        <Text style={[styles.sub, { color: p.muted }]} numberOfLines={1}>{bill.provider}</Text>
      </View>
      <DeadlineChip info={nearest.info} what={what} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: RADIUS.panel, paddingHorizontal: space.l, paddingVertical: space.s, marginBottom: space.l },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 14 },
});
