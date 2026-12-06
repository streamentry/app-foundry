import type { ReactElement, ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardFill } from './KeyboardFill';
import { CONTENT_MAX, ScreenFooter } from './layout';
import { space, useSweepTheme } from './theme';

/** A virtualised screen for lists that grow with use. Content stays in a centred column of at most 720pt. */
export function ListScreen<T>({ data, renderItem, keyExtractor, header, empty, footer, getItemType, stickyHeaderIndices }: {
  data: readonly T[];
  renderItem: (item: T, index: number) => ReactElement;
  keyExtractor: (item: T) => string;
  header?: ReactElement;
  empty?: ReactElement;
  footer?: ReactNode;
  getItemType?: (item: T) => string;
  stickyHeaderIndices?: number[];
}) {
  const { p } = useSweepTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = Math.max(20, (width - CONTENT_MAX) / 2);
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <View style={{ flex: 1 }}>
        <FlashList
          data={data}
          renderItem={({ item, index }) => renderItem(item, index)}
          keyExtractor={keyExtractor}
          getItemType={getItemType}
          stickyHeaderIndices={stickyHeaderIndices}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: pad, paddingTop: space.l, paddingBottom: footer ? space.l : 40 + insets.bottom }}
        />
      </View>
      {footer ? <ScreenFooter footer={footer} /> : null}
    </KeyboardFill>
  );
}
