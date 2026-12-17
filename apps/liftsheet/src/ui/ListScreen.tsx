import type { ReactElement, ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTENT_MAX, ScreenFooter } from './components';
import { KeyboardFill } from './KeyboardFill';
import { space, useLiftTheme } from './theme';

/** A virtualised screen for lists that grow with use. Content stays in a centred column of at most 720pt. */
export function ListScreen<T>({
  data,
  renderItem,
  keyExtractor,
  header,
  empty,
  listFooter,
  footer,
}: {
  data: readonly T[];
  renderItem: (item: T) => ReactElement;
  keyExtractor: (item: T) => string;
  header?: ReactElement;
  empty?: ReactElement;
  listFooter?: ReactElement;
  footer?: ReactNode;
}) {
  const { p } = useLiftTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = Math.max(20, (width - CONTENT_MAX) / 2);
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <View style={{ flex: 1 }}>
        <FlashList
          data={data}
          renderItem={({ item }) => renderItem(item)}
          keyExtractor={keyExtractor}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={listFooter}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: pad,
            paddingTop: space.l,
            paddingBottom: footer ? space.l : 40 + insets.bottom,
          }}
        />
      </View>
      {footer ? <ScreenFooter footer={footer} inFlow /> : null}
    </KeyboardFill>
  );
}
