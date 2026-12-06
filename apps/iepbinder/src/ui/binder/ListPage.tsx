import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { Button, EmptyState } from '../components';
import { space, useBinderTheme } from '../theme';
import { PageHeader } from './PageHeader';

export const PAGE_PAD = { paddingStart: 26, paddingEnd: 16 } as const;

/**
 * A binder page that lists records: serif title, the child switcher, rows, and one pinned Add button.
 * An empty page shows its symbol, one line and the same Add action.
 */
export function ListPage<T>({ title, data, render, keyOf, emptyIcon, emptyTitle, addLabel, addA11y, onAdd, header, extraData }: {
  title: string; data: readonly T[]; render: (item: T) => ReactNode; keyOf: (item: T) => string; emptyIcon: IconName; emptyTitle: string;
  addLabel: string; addA11y: string; onAdd: () => void; header?: ReactNode; extraData?: unknown;
}) {
  const { p } = useBinderTheme();
  const insets = useSafeAreaInsets();
  const add = <Button icon="add" label={addLabel} accessibilityLabel={addA11y} onPress={onAdd} />;
  return (
    <View style={styles.fill}>
      <FlashList
        data={data}
        renderItem={({ item }) => <>{render(item)}</>}
        keyExtractor={keyOf}
        extraData={extraData}
        ListHeaderComponent={<View><PageHeader title={title} />{header}</View>}
        ListEmptyComponent={<EmptyState icon={emptyIcon} title={emptyTitle}>{add}</EmptyState>}
        contentContainerStyle={{ ...PAGE_PAD, paddingTop: space.m, paddingBottom: space.l }}
      />
      {data.length > 0 ? (
        <View style={[styles.footer, { borderTopColor: p.rule, backgroundColor: p.panel, paddingBottom: insets.bottom + space.s }]}>{add}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  footer: { paddingStart: 26, paddingEnd: 16, paddingTop: space.s, borderTopWidth: StyleSheet.hairlineWidth },
});
