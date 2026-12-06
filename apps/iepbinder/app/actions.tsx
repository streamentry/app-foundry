import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isOverdue, MEETING_LABELS, openActions } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, EmptyState } from '../src/ui/components';
import { showDay } from '../src/ui/format';
import { ActionRow } from '../src/ui/rows/ActionRow';
import { space, tabular, useBinderTheme } from '../src/ui/theme';
import { useActionOps } from '../src/ui/useActionOps';

/** Every open promise for the child, soonest due first, so every overdue one is a single tap away. */
export default function Actions() {
  const { p } = useBinderTheme();
  const insets = useSafeAreaInsets();
  const { records, activeChild, today } = useApp();
  const ops = useActionOps();
  const list = useMemo(() => (activeChild ? openActions(records.meetings, activeChild.id) : []), [records.meetings, activeChild]);
  const late = list.filter((o) => isOverdue(o.action, today)).length;
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={list}
        keyExtractor={(o) => o.action.id}
        extraData={today}
        ListHeaderComponent={(
          <View>
            {ops.error ? <Banner tone="error" text={ops.error} onDismiss={ops.clearError} /> : null}
            <Text accessibilityRole="header" style={[styles.count, tabular, { color: late > 0 ? p.overdue : p.ink }]}>
              {late > 0 ? `${late} overdue` : 'Nothing overdue'}
            </Text>
          </View>
        )}
        ListEmptyComponent={<EmptyState icon="todo" title="No open actions" />}
        renderItem={({ item }) => (
          <ActionRow
            item={item.action}
            today={today}
            context={`${MEETING_LABELS[item.meeting.type]} ${showDay(item.meeting.date)}`}
            onComplete={ops.complete}
            onDrop={(id) => router.push({ pathname: '/reason-form', params: { kind: 'drop-action', id } })}
          />
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.m, paddingBottom: insets.bottom + space.xl }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  count: { fontSize: 20, fontWeight: '700', marginBottom: space.s },
});
